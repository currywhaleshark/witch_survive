@echo off
cd /d "%~dp0"
if not exist node_modules (
    call npm ci
    if errorlevel 1 goto failed
)
python tools\share.py --serve --show
if not errorlevel 1 exit /b 0
:failed
pause
exit /b 1
