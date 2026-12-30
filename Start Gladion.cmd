@echo off
setlocal
title MoveMaster - Gladion engine
echo MoveMaster 5 ^| Gladion v1.1 engine for Random Battle
echo.
cd /d "%~dp0"
set "PYTHONNOUSERSITE=1"
set "PYTHONUTF8=1"
set "PYTHONPATH="
set "MISSING="
for %%F in (gladion.onnx encoder_spec.json set_priors.json battles.py damage.py effects.py encoder.py encoder_v2.py history.py setpriors.py) do (
 if not exist "engine\%%F" (
  echo Missing: engine\%%F
  set "MISSING=1"
 )
)
if defined MISSING (
 echo.
 echo Some Gladion files are missing. Download MoveMaster again and extract the whole folder:
 echo https://github.com/G-Wahbit/MoveMaster---Pokemon-Showdown-Assistant/releases/latest
 goto end
)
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
