@echo off
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 server.py
  goto end
)
where python >nul 2>nul
if not errorlevel 1 (
  python server.py
  goto end
)
echo Python 3 is required for the source version.
:end
pause
