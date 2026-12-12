@echo off
setlocal
set "PS=pwsh"
where pwsh >nul 2>nul
if errorlevel 1 set "PS=powershell"
"%PS%" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0start-app.ps1"
if errorlevel 1 start "" notepad "%~dp0入口\启动日志.txt"
endlocal
