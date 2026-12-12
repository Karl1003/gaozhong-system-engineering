$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$desktop = [Environment]::GetFolderPath('Desktop')
if (-not $desktop -or -not (Test-Path -LiteralPath $desktop)) { throw '找不到当前用户桌面目录' }

$launcher = [System.IO.Path]::GetFullPath((Join-Path (Split-Path -Parent $root) '启动学业工作台.cmd'))
if (-not (Test-Path -LiteralPath $launcher)) { throw "入口不存在：$launcher" }
$icon = Join-Path $root 'assets\app-icon.ico'
if (-not (Test-Path -LiteralPath $icon)) { throw "图标不存在：$icon" }

$name = '学业工作台.lnk'
$path = Join-Path $desktop $name
$shell = New-Object -ComObject WScript.Shell
$sc = $shell.CreateShortcut($path)
$sc.TargetPath = $launcher
$sc.Arguments = ''
$sc.WorkingDirectory = Split-Path -Parent $launcher
$sc.IconLocation = $icon + ',0'
$sc.Description = '学业工作台 · 守中致通（唯一桌面入口）'
$sc.Save()
Write-Host ("OK  {0} -> {1}" -f $path, $launcher)

$legacy = @(
  '解行相应.lnk', '巧传成范.lnk', '法依程式.lnk',
  '照见.lnk', '学业知识库.lnk', '知识库.lnk', '般若藏.lnk', '般若经藏.lnk', '贝叶书斋.lnk',
  '百工.lnk', '工具箱.lnk', '墨经器集.lnk', '墨矩工坊.lnk', '墨矩器集.lnk',
  '绳墨.lnk', '建设区.lnk', 'AI主题全景.lnk', '法度台.lnk', '法度权衡.lnk'
)
$product = Split-Path -Parent $root
foreach ($n in $legacy) {
  $p = Join-Path $desktop $n
  if (-not (Test-Path -LiteralPath $p)) { continue }
  $s = $shell.CreateShortcut($p)
  $hay = "$($s.TargetPath) $($s.Arguments)"
  if ($hay -match [regex]::Escape($product)) {
    Remove-Item -LiteralPath $p -Force
    Write-Host "OK  已删除旧入口 $p"
  } else {
    Write-Host "SKIP 保留非本套入口 $p（target=$($s.TargetPath)）"
  }
}
