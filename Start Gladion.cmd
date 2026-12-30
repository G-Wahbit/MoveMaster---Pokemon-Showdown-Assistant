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
 echo Gladion is not included with MoveMaster. Add the files above to the engine folder.
 echo The download links are in README.md, under "Add Gladion".
 goto end
)
if exist "..\..\work\v2\deps\poke_env\__init__.py" (
 set "PYTHONPATH=%CD%\..\..\work\v2\deps"
 python engine\server.py
 goto end
)
if exist "engine\foulplay\python\Lib\site-packages\onnxruntime\__init__.py" (
 "engine\foulplay\python\python.exe" engine\server.py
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
