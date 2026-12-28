$ErrorActionPreference = 'SilentlyContinue'

$env:Path = 'D:\Tools\bin;D:\Tools\blender\blender-4.5.9-windows-x64;' + $env:Path

$tools = @(
  @{ Name = 'node'; Note = 'JavaScript 运行时（项目脚本）' },
  @{ Name = 'npm'; Note = 'Node 包管理' },
  @{ Name = 'git'; Note = '版本管理' },
  @{ Name = 'python'; Note = 'Python 运行时' },
  @{ Name = 'pip'; Note = 'Python 包管理' },
  @{ Name = 'uv'; Note = 'Python 项目/依赖管理（D 盘）' },
  @{ Name = 'gh'; Note = 'GitHub CLI' },
  @{ Name = 'lark-cli'; Note = '飞书/豆包应用 CLI' },
  @{ Name = 'rg'; Note = 'ripgrep 搜索' },
  @{ Name = 'ffmpeg'; Note = '音视频处理' },
  @{ Name = 'code'; Note = 'VS Code' },
  @{ Name = 'curl'; Note = '网络请求' },
  @{ Name = 'winget'; Note = 'Windows 包管理' },
  @{ Name = 'jq'; Note = 'JSON 命令行处理（D 盘）' },
  @{ Name = 'pandoc'; Note = 'Markdown 文档转换（D 盘）' },
  @{ Name = 'sqlite3'; Note = 'SQLite 命令行（D 盘）' },
  @{ Name = 'duckdb'; Note = 'DuckDB 本地分析数据库（D 盘）' },
  @{ Name = '7zr'; Note = '7-Zip 轻量解压（D 盘）' },
  @{ Name = 'blender'; Note = 'Blender 4.5 LTS 便携版（D 盘）' }
)

Write-Output ('环境自检 · ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'))
Write-Output ('主机: ' + $env:COMPUTERNAME + ' · 用户: ' + $env:USERNAME)
Write-Output ''
Write-Output ('{0,-10} {1,-6} {2,-12} {3}' -f '工具', '状态', '版本', '路径 / 说明')
Write-Output ('-' * 100)
$ok = 0
foreach ($t in $tools) {
  $cmd = Get-Command $t.Name -ErrorAction SilentlyContinue
  if ($cmd) {
    $version = $null
    switch ($t.Name) {
      'node'     { $version = (& node --version 2>$null) }
      'npm'      { $version = (& npm --version 2>$null) }
      'git'      { $version = ((& git --version 2>$null) -replace '^git version ', '') }
      'python'   { $version = (& python --version 2>$null) }
      'pip'      { $version = (& pip --version 2>$null) }
      'uv'       { $version = (& uv --version 2>$null) }
      'gh'       { $version = (& gh --version 2>$null | Select-Object -First 1) }
      'lark-cli' { $version = (& lark-cli --version 2>$null | Select-Object -First 1) }
      'rg'       { $version = (& rg --version 2>$null | Select-Object -First 1) }
      'ffmpeg'   { $version = '已安装' }
      'code'     { $version = '已安装' }
      'curl'     { $version = (& curl --version 2>$null | Select-Object -First 1) }
      'winget'   { $version = (& winget --version 2>$null) }
      'jq'       { $version = (& jq --version 2>$null) }
      'pandoc'   { $version = ((& pandoc --version 2>$null | Select-Object -First 1) -replace '^pandoc\s+', '') }
      'sqlite3'  { $version = ((& sqlite3 --version 2>$null) -split '\s+')[0] }
      'duckdb'   { $version = (& duckdb --version 2>$null) }
      '7zr'      { $version = '已安装' }
      'blender'  { $version = ((& blender --version 2>$null | Select-Object -First 1) -replace '^Blender\s+', '') }
    }
    $v = if ($version) { ([string]$version).Trim() } else { '已安装' }
    if ($v.Length -gt 12) { $v = $v.Substring(0, 12) }
    Write-Output ('{0,-10} {1,-6} {2,-12} {3}' -f $t.Name, 'OK', $v, $cmd.Source)
    $ok++
  } else {
    Write-Output ('{0,-10} {1,-6} {2,-12} {3}' -f $t.Name, '缺失', '-', $t.Note)
  }
}
Write-Output ''
Write-Output ('已检测到 {0}/{1} 项。' -f $ok, $tools.Count)
Write-Output 'D 盘常用工具目录：'
foreach ($d in @('D:\Tools\bin', 'D:\Tools\Python312', 'D:\Tools\Python312\Scripts', 'D:\Tools\nodejs', 'D:\Tools\node-v24.24.0-win-x64', 'D:\Tools\Git', 'D:\Tools\ffmpeg', 'D:\Tools\duckdb', 'D:\Tools\sqlite', 'D:\Tools\blender')) {
  if (Test-Path -LiteralPath $d) { Write-Output ('  OK   ' + $d) } else { Write-Output ('  --   ' + $d + '（无）') }
}
Write-Output ''
Write-Output '说明：jq、pandoc、sqlite3、duckdb、7zr 已放入 D:\Tools\bin 并加入用户 PATH；Blender 4.5.9 LTS 便携版位于 D:\Tools\blender 并加入用户 PATH。GitHub 直连 release 可能不稳，可用清华镜像、PyPI 镜像或 gh-proxy.com 下载。'