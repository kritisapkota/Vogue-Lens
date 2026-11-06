@echo off
setlocal
cd /d "%~dp0"
if not exist .env copy .env.example .env >nul
echo Starting Vogue Lens. Review .env before using it beyond local development.
docker compose up --build -d
if errorlevel 1 (
  echo Startup failed. Check Docker Desktop and the messages above.
  pause
  exit /b 1
)
echo.
echo Vogue Lens is starting. Open http://localhost:3000 after the containers become healthy.
echo API version check: http://localhost:8080/api/version
pause
