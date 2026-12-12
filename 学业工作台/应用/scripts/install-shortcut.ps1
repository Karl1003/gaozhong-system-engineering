

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$desktop = [Environment]::GetFolderPath('Desktop')
if (-not $desktop -or -not (Test-Path -LiteralPath $desktop)) { throw '找不到当前用户桌面目录' }

$vbs = Join-Path $root '启动学业工作台.vbs'
$icon = Join-Path $root 'assets\app-icon.ico'
$version = (Get-Content -LiteralPath (Join-Path $root 'VERSION') -Raw -Encoding UTF8).Trim()
if (-not (Test-Path -LiteralPath $vbs)) { throw "缺少启动脚本：$vbs" }
if (-not (Test-Path -LiteralPath $icon)) { throw "缺少图标：$icon" }

$shortcutPath = Join-Path $desktop '守中致通.lnk'
$wscript = Join-Path $env:WINDIR 'System32\wscript.exe'
$shell = New-Object -ComObject WScript.Shell
$sc = $shell.CreateShortcut($shortcutPath)
$sc.TargetPath = $wscript
$sc.Arguments = '"' + $vbs + '"'
$sc.WorkingDirectory = $root
$sc.IconLocation = $icon + ',0'
$sc.Description = '守中致通 · 学业工作台 Centered Flow V' + $version + ' · 本地优先'
$sc.Save()
Write-Host "OK  已创建 $shortcutPath"

foreach ($name in @('环中.lnk', '学业工作台.lnk', '道枢台.lnk', '道枢总台.lnk', '道枢草堂.lnk')) {
  $p = Join-Path $desktop $name
  if (-not (Test-Path -LiteralPath $p)) { continue }
  $s = $shell.CreateShortcut($p)
  $isOurs = ($s.TargetPath -match 'wscript\.exe$') -and ($s.Arguments -match '启动学业工作台\.vbs')
  if ($isOurs) {
    Remove-Item -LiteralPath $p -Force
    Write-Host "OK  已删除旧入口 $p"
  } else {
    Write-Host "SKIP 保留非本应用入口 $p（target=$($s.TargetPath)）"
  }
}