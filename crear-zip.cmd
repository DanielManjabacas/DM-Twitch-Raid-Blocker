@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0crear-zip.ps1"
if errorlevel 1 echo No se ha podido crear el .zip.
pause
