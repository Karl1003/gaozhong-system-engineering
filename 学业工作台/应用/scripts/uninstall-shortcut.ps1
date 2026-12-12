
$ErrorActionPreference = 'Stop'
$desktop = [Environment]::GetFolderPath('Desktop')
foreach ($name in @('守中致通.lnk', '环中.lnk', '学业工作台.lnk', '道枢台.lnk', '道枢总台.lnk', '道枢草堂.lnk')) {
  $shortcutPath = Join-Path $desktop $name
  if (Test-Path -LiteralPath $shortcutPath) {
    Remove-Item -LiteralPath $shortcutPath -Force
    Write-Host "OK  已删除 $shortcutPath"
  } else {
    Write-Host "SKIP 不存在：$shortcutPath"
  }
}
