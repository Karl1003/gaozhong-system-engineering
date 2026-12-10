

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$desktop = [Environment]::GetFolderPath('Desktop')
if (-not $desktop -or -not (Test-Path -LiteralPath $desktop)) { throw '找不到当前用户桌面目录' }

$knowledge = [System.IO.Path]::GetFullPath((Join-Path (Split-Path -Parent $root) '源\知识库\index.html'))
$toolboxLauncher = [System.IO.Path]::GetFullPath((Join-Path (Split-Path -Parent $root) '工具链\墨矩器集\启动巧传成范.cmd'))
$build = [System.IO.Path]::GetFullPath((Join-Path (Split-Path -Parent $root) '源\建设区\建设区.html'))

$items = @(
  @{
    Name = '解行相应.lnk'
    Target = $knowledge
    Args = ''
    Check = $knowledge
    WorkDir = Split-Path -Parent $knowledge
    Icon = (Join-Path $root 'assets\product-knowledge.ico')
    Desc = '解行相应 · 知识库 Learning in Practice'
    Legacy = @('照见.lnk', '学业知识库.lnk', '知识库.lnk', '般若藏.lnk', '般若经藏.lnk', '贝叶书斋.lnk')
    ProductPattern = '学业知识库'
  },
  @{
    Name = '巧传成范.lnk'
    Target = $toolboxLauncher
    Args = ''
    Check = $toolboxLauncher
    WorkDir = Split-Path -Parent $toolboxLauncher
    Icon = (Join-Path $root 'assets\product-toolbox.ico')
    Desc = '巧传成范 · 工具箱 Craft into Form · 本机工具链'
    Legacy = @('百工.lnk', '工具箱.lnk', '墨矩器集.lnk', '墨经器集.lnk', '墨矩工坊.lnk')
    ProductPattern = 'utility-toolbox|MoJuKitSet|墨矩|工具链'
  },
  @{
    Name = '法依程式.lnk'
    Target = $build
    Args = ''
    Check = $build
    WorkDir = Split-Path -Parent $build
    Icon = (Join-Path $root 'assets\product-build.ico')
    Desc = '法依程式 · 建设区 By the Program'
    Legacy = @('绳墨.lnk', '建设区.lnk', 'AI主题全景.lnk', '法度台.lnk', '法度权衡.lnk')
    ProductPattern = 'AI主题全景'
  }
)

$shell = New-Object -ComObject WScript.Shell
foreach ($item in $items) {
  if (-not (Test-Path -LiteralPath $item.Check)) { throw "入口不存在：$($item.Check)" }
  if (-not (Test-Path -LiteralPath $item.Icon)) { throw "图标不存在：$($item.Icon)" }
  $path = Join-Path $desktop $item.Name
  $sc = $shell.CreateShortcut($path)
  $sc.TargetPath = $item.Target
  $sc.Arguments = $item.Args
  $sc.WorkingDirectory = $item.WorkDir
  $sc.IconLocation = $item.Icon + ',0'
  $sc.Description = $item.Desc
  $sc.Save()
  Write-Host ("OK  {0} -> {1} {2}" -f $path, $item.Target, $item.Args)
}

foreach ($item in $items) {
  foreach ($name in $item.Legacy) {
    $p = Join-Path $desktop $name
    if (-not (Test-Path -LiteralPath $p)) { continue }
    $s = $shell.CreateShortcut($p)
    $hay = "$($s.TargetPath) $($s.Arguments)"
    if ($hay -match $item.ProductPattern) {
      Remove-Item -LiteralPath $p -Force
      Write-Host "OK  已删除旧入口 $p"
    } else {
      Write-Host "SKIP 保留非本套入口 $p（target=$($s.TargetPath)）"
    }
  }
}