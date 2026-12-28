@echo off
cd /d "%~dp0"
python tools\share.py --serve --show
if errorlevel 1 pause
