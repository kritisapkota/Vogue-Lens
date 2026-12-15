FROM mysql:8.0

COPY init.sql /docker-entrypoint-initdb.d/init.sql

# Tune memory footprint so MySQL 8 runs reliably on a 512 MB Render Starter instance
CMD ["--innodb-buffer-pool-size=128M", "--performance-schema=OFF", "--max-connections=50"]
