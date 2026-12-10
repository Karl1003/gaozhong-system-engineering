@echo off
chcp 936 >nul
if exist "%~dp0..\产出物\台\学业工作台\应用\index.html" start "" "%~dp0..\产出物\台\学业工作台\应用\index.html"
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd"') do set TODAY=%%i
if not exist "%~dp0..\03-学习运营\今日\%TODAY%.md" powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0..\03-学习运营\今日\新建今日卡.ps1" -Date "%TODAY%" >nul
start "" "%~dp0..\03-学习运营\今日\%TODAY%.md"
exit
