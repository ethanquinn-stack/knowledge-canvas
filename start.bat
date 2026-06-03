@echo off
title Knowledge Canvas
cd /d "%~dp0"

if not exist "node_modules\" (
    echo First run - installing dependencies, please wait...
    call npm install
    echo.
)

echo Starting Knowledge Canvas...
echo Browser will open automatically.
echo Close this window to exit.
start "" npm start
