@echo off
rem Double-click this file to start Trading Academy on Windows.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
echo Checking packages. The first run takes a few minutes...
call npm install
if errorlevel 1 (
  echo npm install failed. Copy the message above and send it to Claude.
  pause
  exit /b 1
)
start "" cmd /c "timeout /t 8 >nul & start http://localhost:3000"
echo Starting the portal at http://localhost:3000  - keep this window open. Close it to stop.
call npm run dev
pause
