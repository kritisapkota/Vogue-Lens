#!/usr/bin/env bash
set -euo pipefail

DB_NAME="${DB_NAME:-vogue_lens}"
DB_USER="${DB_USERNAME:-vogue_user}"
DB_PASS="${DB_PASSWORD:-}"
ROOT_PASS="${MYSQL_ROOT_PASSWORD:-}"

if [ -z "$DB_PASS" ]; then
  DB_PASS="$(openssl rand -hex 16)"
fi
if [ -z "$ROOT_PASS" ]; then
  ROOT_PASS="$(openssl rand -hex 16)"
fi

if ! printf '%s' "$DB_NAME" | grep -Eq '^[A-Za-z0-9_]+$'; then
  echo "[entrypoint] Invalid DB_NAME: must contain only alphanumeric characters and underscores" >&2
  exit 1
fi

escape_sql() {
  printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e "s/'/''/g"
}

mkdir -p /var/run/mysqld /app/uploads
find /var/lib/vogue_mysql /var/run/mysqld \! -user mysql -exec chown --no-dereference mysql:mysql '{}' +

INIT_DIR="/run/mysqld-init"
install -d -m 0700 -o mysql -g mysql "$INIT_DIR"
INIT_FILE="${INIT_DIR}/runtime-init.sql"

ESC_USER="$(escape_sql "$DB_USER")"
ESC_PASS="$(escape_sql "$DB_PASS")"
ESC_ROOT="$(escape_sql "$ROOT_PASS")"

umask 077
{
  printf "CREATE USER IF NOT EXISTS '%s'@'127.0.0.1' IDENTIFIED BY '%s';\n" "$ESC_USER" "$ESC_PASS"
  printf "CREATE USER IF NOT EXISTS '%s'@'localhost' IDENTIFIED BY '%s';\n" "$ESC_USER" "$ESC_PASS"
  printf "GRANT ALL PRIVILEGES ON \`%s\`.* TO '%s'@'127.0.0.1';\n" "$DB_NAME" "$ESC_USER"
  printf "GRANT ALL PRIVILEGES ON \`%s\`.* TO '%s'@'localhost';\n" "$DB_NAME" "$ESC_USER"
  printf "ALTER USER 'root'@'localhost' IDENTIFIED BY '%s';\n" "$ESC_ROOT"
  printf "FLUSH PRIVILEGES;\n"
} > "$INIT_FILE"
chown mysql:mysql "$INIT_FILE"
chmod 0600 "$INIT_FILE"

ulimit -n 4096 2>/dev/null || ulimit -Sn 4096 2>/dev/null || true

mysqld \
  --user=mysql \
  --datadir=/var/lib/vogue_mysql \
  --socket=/var/run/mysqld/mysqld.sock \
  --pid-file=/var/lib/vogue_mysql/mysqld.pid \
  --bind-address=127.0.0.1 \
  --port=3306 \
  --init-file="$INIT_FILE" \
  --open-files-limit=4096 \
  --innodb-buffer-pool-size=32M \
  --innodb-log-buffer-size=4M \
  --innodb-redo-log-capacity=32M \
  --skip-log-bin \
  --performance-schema=OFF \
  --max-connections=20 \
  --table-open-cache=64 \
  --host-cache-size=0 \
  --mysqlx=0 \
  --log-error-verbosity=2 &
MYSQL_PID=$!

echo "[entrypoint] Waiting for MySQL readiness (PID ${MYSQL_PID})..."
READY=0
for i in $(seq 1 90); do
  if [ -S /var/run/mysqld/mysqld.sock ] && MYSQL_PWD="$DB_PASS" timeout -k 1 2 mysqladmin --protocol=SOCKET --socket=/var/run/mysqld/mysqld.sock --connect-timeout=2 -u"$DB_USER" ping --silent >/dev/null 2>&1; then
    echo "[entrypoint] MySQL ready in ${i}s"
    READY=1
    break
  fi
  if ! kill -0 "$MYSQL_PID" 2>/dev/null; then
    MYSQL_EXIT=0
    wait "$MYSQL_PID" || MYSQL_EXIT=$?
    echo "[entrypoint] MySQL exited prematurely during startup (exit code: ${MYSQL_EXIT})" >&2
    rm -rf "$INIT_DIR"
    if [ "$MYSQL_EXIT" -eq 0 ]; then
      exit 1
    fi
    exit "$MYSQL_EXIT"
  fi
  sleep 1
done

rm -rf "$INIT_DIR"
if [ "$READY" -ne 1 ]; then
  echo "[entrypoint] Timed out waiting for MySQL after 90s" >&2
  kill -TERM "$MYSQL_PID" 2>/dev/null || true
  MYSQL_EXIT=0
  wait "$MYSQL_PID" 2>/dev/null || MYSQL_EXIT=$?
  echo "[entrypoint] Terminated unresponsive MySQL (exit code: ${MYSQL_EXIT})" >&2
  exit 1
fi

export DB_URL="jdbc:mysql://127.0.0.1:3306/${DB_NAME}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
export DB_USERNAME="$DB_USER"
export DB_PASSWORD="$DB_PASS"
export DB_MAX_POOL_SIZE="${DB_MAX_POOL_SIZE:-3}"
export UPLOAD_DIR="${UPLOAD_DIR:-/app/uploads}"
export PORT="${PORT:-8080}"

echo "[entrypoint] Starting Spring Boot on 0.0.0.0:${PORT}..."
java \
  -Xms48m \
  -Xmx144m \
  -XX:MaxMetaspaceSize=88m \
  -XX:ReservedCodeCacheSize=32m \
  -XX:+UseSerialGC \
  -XX:TieredStopAtLevel=1 \
  -Djava.net.preferIPv4Stack=true \
  -Dserver.address=0.0.0.0 \
  -Dserver.port="${PORT}" \
  -jar /app/app.jar &
JAVA_PID=$!

shutdown_handler() {
  echo "[entrypoint] Received stop signal; shutting down Spring Boot and MySQL..."
  kill -TERM "$JAVA_PID" 2>/dev/null || true
  wait "$JAVA_PID" 2>/dev/null || true
  MYSQL_PWD="$ROOT_PASS" mysqladmin --socket=/var/run/mysqld/mysqld.sock -uroot shutdown 2>/dev/null || kill -TERM "$MYSQL_PID" 2>/dev/null || true
  wait "$MYSQL_PID" 2>/dev/null || true
  exit 0
}
trap shutdown_handler SIGTERM SIGINT

set +e
wait -n "$MYSQL_PID" "$JAVA_PID"
EXIT_CODE=$?
set -e

echo "[entrypoint] Supervised process exited unexpectedly (code $EXIT_CODE); stopping container..." >&2
kill -TERM "$JAVA_PID" 2>/dev/null || true
MYSQL_PWD="$ROOT_PASS" mysqladmin --socket=/var/run/mysqld/mysqld.sock -uroot shutdown 2>/dev/null || kill -TERM "$MYSQL_PID" 2>/dev/null || true
wait || true
if [ "$EXIT_CODE" -eq 0 ]; then
  EXIT_CODE=1
fi
exit "$EXIT_CODE"
