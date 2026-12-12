param(
  [string]$Target = 'E:\高中系统工程',
  [string]$RepoUrl = 'https://github.com/Karl1003/gaozhong-system-engineering.git'
)

$ErrorActionPreference = 'Stop'

function Say($t) { Write-Host $t }

Say '== 1. 工具检查 =='
foreach ($t in @('git', 'node', 'python')) {
  $mark = '缺'
  if (Get-Command $t -ErrorAction SilentlyContinue) { $mark = 'OK' }
  Say ("  {0}: {1}" -f $t, $mark)
}
$node = 'D:\Tools\nodejs\node.exe'
$py = 'D:\Tools\Python312\python.exe'
Say ("  node@D:\Tools: " + (Test-Path $node))
Say ("  python@D:\Tools: " + (Test-Path $py))
$obsidian = 'D:\Workspace\Programs\Obsidian\Obsidian.exe'
Say ("  Obsidian: " + (Test-Path $obsidian))

Say '== 2. 取工程 =='
if (Test-Path (Join-Path $Target '.git')) {
  Push-Location $Target
  git -c http.version=HTTP/1.1 fetch origin main
  git checkout main
  git -c http.version=HTTP/1.1 pull --ff-only origin main
  Pop-Location
  Say ("  已存在，拉到最新：" + $Target)
} else {
  $parent = Split-Path -Parent $Target
  if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }
  Say '  私有仓库需要先 gh auth login 或配置凭据；下面用 https 克隆'
  git -c http.version=HTTP/1.1 clone $RepoUrl $Target
  Say ("  已克隆：" + $Target)
}

Say '== 3. 库配置 =='
$obsDir = Join-Path $Target '.obsidian'
Say ("  .obsidian 随仓库带下来：" + (Test-Path $obsDir))
Say '  用 Obsidian「打开文件夹作为库」指向 ' + $Target + '，不要再建第二个库'

Say '== 4. 三道闸门 =='
Push-Location (Join-Path $Target '学业工作台\应用')
& $py 'scripts\check-engineering-contract.py' | Select-Object -Last 1
& $node 'scripts\check-paths.mjs' | Select-Object -Last 1
& $node 'scripts\check-export-ui.mjs' | Select-Object -Last 1
Pop-Location

Say '== 5. 收尾 =='
Say '  桌面快捷方式：跑 学业工作台\应用\scripts\install-product-shortcuts.ps1'
Say '  开工入口：学业工作台\启动学业工作台.cmd'
Say '  推代码前确认 git status 干净；本机与远端哈希一致才算同步'
