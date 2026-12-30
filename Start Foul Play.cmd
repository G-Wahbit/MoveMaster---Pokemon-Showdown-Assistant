@echo off
setlocal
cd /d "%~dp0"
title MoveMaster - Foul Play engine
echo MoveMaster 5 ^| Foul Play engine for OU, UU and RU
echo.
set "PYTHONUTF8=1"
set "PYTHONNOUSERSITE=1"
if exist "engine\foulplay\python\python.exe" (
 "engine\foulplay\python\python.exe" engine\foulplay_server.py
 goto end
)
if not exist "engine\foul-play\fp\search\main.py" (
 echo Foul Play is not in this folder.
 echo.
 echo The easy way is the Windows download, which has Foul Play ready inside:
 echo https://github.com/G-Wahbit/MoveMaster---Pokemon-Showdown-Assistant/releases/latest
 echo Extract it, then run Start Foul Play.cmd again from there.
 goto end
)
rem Manual setup: your own Python 3.11+, Rust, and Foul Play in engine\foul-play
if not exist ".venv-foulplay\Scripts\python.exe" (
 python -m venv .venv-foulplay
 if errorlevel 1 goto end
)
if not exist ".venv-foulplay\ready" (
 ".venv-foulplay\Scripts\python.exe" -m pip install --upgrade pip==24.2
 ".venv-foulplay\Scripts\python.exe" -m pip install -r engine\foul-play\requirements.txt
 if errorlevel 1 goto end
 echo Installed> ".venv-foulplay\ready"
)
".venv-foulplay\Scripts\python.exe" engine\foulplay_server.py
:end
pause
