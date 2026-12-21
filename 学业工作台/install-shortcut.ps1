$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$desktop = [Environment]::GetFolderPath('Desktop')
$startup = [Environment]::GetFolderPath('Startup')
$vbs = Join-Path $root '启动学业工作台.vbs'
$icon = Join-Path $root '应用\assets\app-icon.ico'
$wscript = Join-Path $env:WINDIR 'System32\wscript.exe'

$ws = New-Object -ComObject WScript.Shell
$lnkPath = Join-Path $desktop '学业工作台.lnk'
$lnk = $ws.CreateShortcut($lnkPath)
$lnk.TargetPath = $wscript
$lnk.Arguments = '"' + $vbs + '"'
$lnk.WorkingDirectory = $root
$lnk.Description = '打开学业工作台（自动确保本机服务）'
if (Test-Path -LiteralPath $icon) { $lnk.IconLocation = $icon + ',0' }
$lnk.WindowStyle = 7
$lnk.Save()

$startupVbs = Join-Path $startup '学业工作台服务.vbs'
$startupCode = @'
Option Explicit
Dim sh, root, ps
Set sh = CreateObject("WScript.Shell")
root = "E:\高中系统工程\学业工作台"
ps = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & root & "\start-app.ps1"" -NoOpen"
sh.Run ps, 0, False
'@
$startupDir = Split-Path -Parent $startupVbs
if (-not (Test-Path -LiteralPath $startupDir)) { New-Item -ItemType Directory -Path $startupDir -Force | Out-Null }
Set-Content -LiteralPath $startupVbs -Value $startupCode -Encoding ASCII
Write-Output "shortcut=$lnkPath"
Write-Output "startup=$startupVbs"