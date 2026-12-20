@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 goto nonode
node -e "if(Number(process.versions.node.split('.')[0])<24)process.exit(1);require('node:sqlite')" >nul 2>&1
if errorlevel 1 goto nonode
echo Starting Eldum. Keep this window open.
start "" /min powershell.exe -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:3000/'"
node server.js
echo.
echo Eldum stopped.
pause
exit /b
:nonode
echo Install Node.js 24 LTS for Windows from https://nodejs.org/en/download
echo Then close this window and double-click START-WINDOWS.bat again.
pause
