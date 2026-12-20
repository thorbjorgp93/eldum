@echo off
setlocal
cd /d "%~dp0"
echo WARNING: This starts Eldum on your local network without account protection.
echo Use ONLY on your trusted private home Wi-Fi. Never forward port 3000 or use public Wi-Fi.
echo Anyone on this network who can reach the app could view or edit your data.
choice /C YN /M "Start home Wi-Fi mode"
if errorlevel 2 exit /b
where node >nul 2>&1
if errorlevel 1 goto nonode
node -e "if(Number(process.versions.node.split('.')[0])<24)process.exit(1);require('node:sqlite')" >nul 2>&1
if errorlevel 1 goto nonode
node server.js --lan
pause
exit /b
:nonode
echo Install Node.js 24 LTS for Windows from https://nodejs.org/en/download
pause
