@echo off
cd /d "%~dp0"

echo Starting VR Viewer Server...
start "VR Server" cmd /c "cd server && npm install && npm run dev"

echo Starting VR Viewer Client...
start "VR Client" cmd /c "cd client && npm install && npm run dev"

echo Both services are starting up!
