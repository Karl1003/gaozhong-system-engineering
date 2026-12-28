$ErrorActionPreference = 'SilentlyContinue'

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
  @{ Name = 'winget'; Note = 'Windows 包管理' }
)

Write-Output ('环境自检 · ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'))
Write-Output ('主机: ' + $env:COMPUTERNAME + ' · 用户: ' + $env:USERNAME)
Write-Output ''
Write-Output ('{0,-10} {1,-6} {2,-10} {3}' -f '工具', '状态', '版本', '路径 / 说明')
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
    }
    $v = if ($version) { ([string]$version).Trim() } else { '已安装' }
    if ($v.Length -gt 12) { $v = $v.Substring(0, 12) }
    Write-Output ('{0,-10} {1,-6} {2,-10} {3}' -f $t.Name, 'OK', $v, $cmd.Source)
    $ok++
  } else {
    Write-Output ('{0,-10} {1,-6} {2,-10} {3}' -f $t.Name, '缺失', '-', $t.Note)
  }
}
Write-Output ''
Write-Output ('已检测到 {0}/{1} 项。' -f $ok, $tools.Count)
Write-Output 'D 盘常用工具目录：'
foreach ($d in @('D:\Tools\Python312', 'D:\Tools\Python312\Scripts', 'D:\Tools\nodejs', 'D:\Tools\node-v24.24.0-win-x64', 'D:\Tools\Git', 'D:\Tools\ffmpeg')) {
  if (Test-Path -LiteralPath $d) { Write-Output ('  OK   ' + $d) } else { Write-Output ('  --   ' + $d + '（无）') }
}
Write-Output ''
Write-Output '说明：jq 的 GitHub 发布包在当前网络不可达，未安装 CLI；JSON 处理可继续用 node / PowerShell ConvertFrom-Json。Blender 仅在三维演示项目真正开工时再装，避免先占 D 盘空间。'