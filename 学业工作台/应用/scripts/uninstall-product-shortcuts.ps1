
$ErrorActionPreference = 'Stop'
$desktop = [Environment]::GetFolderPath('Desktop')
$names = @('解行相应.lnk', '巧传成范.lnk', '法依程式.lnk', '照见.lnk', '百工.lnk', '绳墨.lnk', '学业知识库.lnk', '知识库.lnk', '工具箱.lnk', '建设区.lnk', '墨矩器集.lnk', 'AI主题全景.lnk', '般若藏.lnk', '般若经藏.lnk', '贝叶书斋.lnk', '墨经器集.lnk', '墨矩工坊.lnk', '法度台.lnk', '法度权衡.lnk')
foreach ($name in $names) {
  $path = Join-Path $desktop $name
  if (Test-Path -LiteralPath $path) {
    Remove-Item -LiteralPath $path -Force
    Write-Host "OK  已删除 $path"
  } else {
    Write-Host "SKIP 不存在：$path"
  }
}
