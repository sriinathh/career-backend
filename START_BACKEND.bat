@echo off
echo.
echo ============================================
echo Starting CareerNexus Backend Server
echo ============================================
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    echo.
)

echo Checking for MongoDB...
echo.
echo PORT: 5000
echo Environment: development
echo.
echo ============================================
echo Starting Node.js server...
echo ============================================
echo.

node server.js

pause
