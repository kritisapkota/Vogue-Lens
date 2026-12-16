FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY backend/pom.xml ./pom.xml
RUN mvn dependency:go-offline -B
COPY backend/src ./src
RUN mvn package -DskipTests -B

FROM mysql:8.0

RUN microdnf install -y java-21-openjdk-headless && microdnf clean all

COPY database/init.sql /tmp/init.sql

# Build-time schema-only MySQL initialization (zero passwords or user credentials in image layers)
RUN mkdir -p /var/lib/vogue_mysql /var/run/mysqld /app/uploads \
    && chmod 750 /var/lib/vogue_mysql \
    && chown -R mysql:mysql /var/lib/vogue_mysql /var/run/mysqld \
    && mysqld --initialize-insecure --user=mysql --datadir=/var/lib/vogue_mysql \
        --innodb-buffer-pool-size=32M --innodb-log-buffer-size=4M \
        --innodb-redo-log-capacity=32M --skip-log-bin \
        --performance-schema=OFF --host-cache-size=0 --mysqlx=0 \
    && mysqld --user=mysql --datadir=/var/lib/vogue_mysql --skip-networking \
        --socket=/var/run/mysqld/init.sock --pid-file=/var/run/mysqld/init.pid \
        --innodb-buffer-pool-size=32M --innodb-log-buffer-size=4M \
        --innodb-redo-log-capacity=32M --skip-log-bin \
        --performance-schema=OFF --host-cache-size=0 --mysqlx=0 --daemonize \
    && for i in $(seq 1 30); do \
         if mysqladmin --socket=/var/run/mysqld/init.sock -uroot ping --silent >/dev/null 2>&1; then break; fi; \
         sleep 1; \
       done \
    && mysql --socket=/var/run/mysqld/init.sock -uroot < /tmp/init.sql \
    && mysqladmin --socket=/var/run/mysqld/init.sock -uroot shutdown \
    && rm -f /tmp/init.sql /var/run/mysqld/init.sock /var/run/mysqld/init.pid

WORKDIR /app
COPY --from=build /build/target/vogue-lens-0.0.1-SNAPSHOT.jar /app/app.jar
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

EXPOSE 8080
ENTRYPOINT ["/app/docker-entrypoint.sh"]
