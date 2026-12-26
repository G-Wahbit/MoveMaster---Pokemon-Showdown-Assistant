@echo off
setlocal
cd /d "%~dp0"
set "PYTHONNOUSERSITE=1"
set "PYTHONUTF8=1"
set "PYTHONPATH="
if exist "..\..\work\v2\deps\poke_env\__init__.py" (
 set "PYTHONPATH=%CD%\..\..\work\v2\deps"
 python engine\server.py
 goto end
)
if not exist ".venv\Scripts\python.exe" (
 python -m venv .venv
 if errorlevel 1 goto end
)
if not exist ".venv\turnscout-ready" (
 ".venv\Scripts\python.exe" -m pip install --only-binary=:all: -r engine\requirements.txt
 if errorlevel 1 goto end
 echo Installed > ".venv\turnscout-ready"
)
".venv\Scripts\python.exe" engine\server.py
:end
pause
