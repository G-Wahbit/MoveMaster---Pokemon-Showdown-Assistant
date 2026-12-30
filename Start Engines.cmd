@echo off
cd /d "%~dp0"
rem Opens Foul Play (OU, UU, RU) and, if its files are present, Gladion (Random Battle) in their own windows.
start "MoveMaster - Foul Play engine" cmd /c "Start Foul Play.cmd"
if exist "engine\gladion.onnx" start "MoveMaster - Gladion engine" cmd /c "Start Gladion.cmd"
