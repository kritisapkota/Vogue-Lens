#!/usr/bin/env bash
set -euo pipefail

DB_NAME="${DB_NAME:-vogue_lens}"
DB_USER="${DB_USERNAME:-vogue_user}"
DB_PASS="${DB_PASSWORD:-}"
ROOT_PASS="${MYSQL_ROOT_PASSWORD:-}"

if [ -z "$DB_PASS" ]; then
  DB_PASS="$(tr -dc 'A-Za-z0-9' </dev/urandom | head -c 24)"
fi
if [ -z "$ROOT_PASS" ]; then
  ROOT_PASS="$(tr -dc 'A-Za-z0-9' </dev/urandom | head -c 24)"
fi

if ! printf '%s' "$DB_NAME" | grep -Eq '^[A-Za-z0-9_]+$'; then
  echo "[entrypoint] Invalid DB_NAME: must contain only alphanumeric characters and underscores" >&2
  exit 1
fi

escape_sql() {
  printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e "s/'/''/g"
}

mkdir -p /var/run/mysqld /app/uploads
chown -R mysql:mysql /var/lib/vogue_mysql /var/run/mysqld

INIT_FILE="/var/run/mysqld/runtime-init.sql"
umask 077
cat > "$INIT_FILE" <<EOF
CREATE USER IF NOT EXISTS '$(escape_sql "$DB_USER")'@'127.0.0.1' IDENTIFIED BY '$(escape_sql "$DB_PASS")';
CREATE USER IF NOT EXISTS '$(escape_sql "$DB_USER")'@'localhost' IDENTIFIED BY '$(escape_sql "$DB_PASS")';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '$(escape_sql "$DB_USER")'@'127.0.0.1';
GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO '$(escape_sql "$DB_USER")'@'localhost';
ALTER USER 'root'@'localhost' IDENTIFIED BY '$(escape_sql "$ROOT_PASS")';
FLUSH PRIVILEGES;
EOF
chown mysql:mysql "$INIT_FILE"

mysqld \
  --user=mysql \
  --datadir=/var/lib/vogue_mysql \
  --socket=/var/run/mysqld/mysqld.sock \
  --bind-address=127.0.0.1 \
  --port=3306 \
  --init-file="$INIT_FILE" \
  --innodb-buffer-pool-size=32M \
  --innodb-log-buffer-size=4M \
  --innodb-redo-log-capacity=32M \
  --performance-schema=OFF \
  --max-connections=20 \
  --table-open-cache=64 \
  --host-cache-size=0 \
  --mysqlx=0 &
MYSQL_PID=$!

echo "[entrypoint] Waiting for MySQL readiness..."
READY=0
for i in $(seq 1 90); do
  if MYSQL_PWD="$DB_PASS" mysqladmin ping -h 127.0.0.1 -P 3306 -u"$DB_USER" --silent >/dev/null 2>&1; then
    echo "[entrypoint] MySQL ready in ${i}s"
    READY=1
    break
  fi
  if ! kill -0 "$MYSQL_PID" 2>/dev/null; then
    echo "[entrypoint] MySQL exited prematurely during startup" >&2
    rm -f "$INIT_FILE"
    exit 1
  fi
  sleep 1
done

rm -f "$INIT_FILE"
if [ "$READY" -ne 1 ]; then
  echo "[entrypoint] Timed out waiting for MySQL" >&2
  kill -TERM "$MYSQL_PID" 2>/dev/null || true
  exit 1
fi

export DB_URL="jdbc:mysql://127.0.0.1:3306/${DB_NAME}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
export DB_USERNAME="$DB_USER"
export DB_PASSWORD="$DB_PASS"
export DB_MAX_POOL_SIZE="${DB_MAX_POOL_SIZE:-3}"
export UPLOAD_DIR="${UPLOAD_DIR:-/app/uploads}"
export PORT="${PORT:-8080}"

java \
  -Xms48m \
  -Xmx144m \
  -XX:MaxMetaspaceSize=88m \
  -XX:ReservedCodeCacheSize=32m \
  -XX:+UseSerialGC \
  -XX:TieredStopAtLevel=1 \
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
