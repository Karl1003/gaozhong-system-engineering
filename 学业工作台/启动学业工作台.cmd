@echo off
setlocal
set "PS=pwsh"
where pwsh >nul 2>nul
if errorlevel 1 set "PS=powershell"
"%PS%" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0start-app.ps1"
if errorlevel 1 (
  echo.
  echo [LAUNCH FAILED] see runtime\launch.log
  if exist "%~dp0runtime\launch.log" start "" notepad "%~dp0runtime\launch.log"
  pause
)
endlocal
