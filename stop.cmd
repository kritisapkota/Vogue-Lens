@echo off
setlocal
cd /d "%~dp0"
docker compose stop
echo Containers stopped. Your database volume is preserved.
pause
