

param([switch]$WithHandoff)
$ErrorActionPreference = 'Stop'
$app = Split-Path -Parent $PSScriptRoot
$productRoot = Split-Path -Parent $app
$webRoot = Join-Path $productRoot '网页版'
$releaseRoot = Join-Path $productRoot '发布'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Read-Utf8([string]$path) {
  return [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
}
function Write-Utf8([string]$path, [string]$text) {
  [System.IO.File]::WriteAllText($path, $text, $utf8NoBom)
}
function Check-File([string]$path, [string]$label) {
  if (-not (Test-Path -LiteralPath $path)) { throw "缺少$label：$path" }
  return (Get-Item -LiteralPath $path)
}
function Resolve-AppPath([string]$path) {
  if ([System.IO.Path]::IsPathRooted($path)) { return $path }
  return (Join-Path $app $path)
}

$versionPath = Join-Path $app 'VERSION'
$configPath = Join-Path $app 'config\workbench.json'
$version = (Read-Utf8 $versionPath).Trim()
$cfg = Read-Utf8 $configPath | ConvertFrom-Json
if ($cfg.product.version -ne $version) { throw "版本不一致：VERSION=$version，workbench.json=$($cfg.product.version)" }
if (-not $cfg.zones -or $cfg.zones.Count -ne 3) { throw "配置必须正好 3 个区" }

$knowledgeZone = $cfg.zones | Where-Object { $_.id -eq 'knowledge' } | Select-Object -First 1
$toolboxZone = $cfg.zones | Where-Object { $_.id -eq 'toolbox' } | Select-Object -First 1
$buildZone = $cfg.zones | Where-Object { $_.id -eq 'build' } | Select-Object -First 1
if (-not $knowledgeZone -or -not $toolboxZone -or -not $buildZone) { throw '三位 id 不完整' }

$knowledgeSource = Resolve-AppPath $knowledgeZone.path
$toolboxSource = Resolve-AppPath $toolboxZone.path
$toolboxSite = Split-Path -Parent $toolboxSource
$buildSource = Resolve-AppPath $buildZone.path
Check-File $knowledgeSource '知识库原件' | Out-Null
Check-File $toolboxSource '工具箱入口' | Out-Null
Check-File $buildSource '建设区原件' | Out-Null
Check-File (Join-Path $app 'config\layout.js') '布局生成物（先运行 build-layout.ps1）' | Out-Null
if (-not (Test-Path -LiteralPath $toolboxSite)) { throw "缺少工具箱站点目录：$toolboxSite" }

if (Test-Path -LiteralPath $webRoot) {
  $resolvedWeb = (Resolve-Path -LiteralPath $webRoot).Path
  if ($resolvedWeb -ne $webRoot) { throw "网页版目录解析异常：$resolvedWeb" }
  Remove-Item -LiteralPath $webRoot -Recurse -Force
}
New-Item -ItemType Directory -Path $webRoot -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $webRoot 'assets') -Force | Out-Null
if (Test-Path -LiteralPath (Join-Path $app 'assets\audio')) {
  New-Item -ItemType Directory -Path (Join-Path $webRoot 'assets\audio') -Force | Out-Null
  Get-ChildItem -LiteralPath (Join-Path $app 'assets\audio') -File | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $webRoot 'assets\audio') -Force
  }
}
if (Test-Path -LiteralPath (Join-Path $app 'assets\lab-icons')) {
  New-Item -ItemType Directory -Path (Join-Path $webRoot 'assets\lab-icons') -Force | Out-Null
  Get-ChildItem -LiteralPath (Join-Path $app 'assets\lab-icons') -File | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $webRoot 'assets\lab-icons') -Force
  }
}
New-Item -ItemType Directory -Path (Join-Path $webRoot 'config') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $webRoot 'runtime') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $webRoot 'zones') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $webRoot 'zones\knowledge') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $webRoot 'zones\toolbox') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $webRoot 'zones\build') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $webRoot 'docs') -Force | Out-Null

Copy-Item -LiteralPath (Join-Path $app 'index.html') -Destination (Join-Path $webRoot 'index.html') -Force
Copy-Item -LiteralPath $versionPath -Destination (Join-Path $webRoot 'VERSION') -Force
Copy-Item -LiteralPath (Join-Path $app 'manifest.webmanifest') -Destination (Join-Path $webRoot 'manifest.webmanifest') -Force
$swSrc = Join-Path $app 'sw.js'
Check-File $swSrc 'Service Worker 离线缓存脚本' | Out-Null
Copy-Item -LiteralPath $swSrc -Destination (Join-Path $webRoot 'sw.js') -Force
Copy-Item -LiteralPath (Join-Path $app 'assets\app-icon.ico') -Destination (Join-Path $webRoot 'favicon.ico') -Force
Get-ChildItem -LiteralPath (Join-Path $app 'config') -File | Where-Object { $_.Extension -in '.js', '.css', '.json' } | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination (Join-Path (Join-Path $webRoot 'config') $_.Name) -Force
}
New-Item -ItemType Directory -Path (Join-Path $webRoot 'styles') -Force | Out-Null
Get-ChildItem -LiteralPath (Join-Path $app 'styles') -File | Where-Object { $_.Extension -in '.css', '.js' } | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $webRoot 'styles') -Force
}
# P0-1 拆分产物：src/ 下的 data.js / app.js / app-boot.js 必须随包复制
$srcDir = Join-Path $app 'src'
if (Test-Path -LiteralPath $srcDir) {
  New-Item -ItemType Directory -Path (Join-Path $webRoot 'src') -Force | Out-Null
  Get-ChildItem -LiteralPath $srcDir -Recurse -File | Where-Object { $_.Extension -eq '.js' } | ForEach-Object {
    $rel = $_.FullName.Substring($srcDir.Length).TrimStart('\')
    $dest = Join-Path (Join-Path $webRoot 'src') $rel
    New-Item -ItemType Directory -Path (Split-Path -Parent $dest) -Force | Out-Null
    Copy-Item -LiteralPath $_.FullName -Destination $dest -Force
  }
}
foreach ($name in @('app-icon-192.png', 'app-icon-512.png')) {
  $assetSrc = Join-Path $app "assets\$name"
  Check-File $assetSrc "网页图标 $name" | Out-Null
  Copy-Item -LiteralPath $assetSrc -Destination (Join-Path $webRoot "assets\$name") -Force
}
if (-not (Test-Path -LiteralPath (Join-Path $app 'assets\figures'))) { throw '缺少应用配图目录：assets/figures' }
Copy-Item -LiteralPath (Join-Path $app 'assets\figures') -Destination (Join-Path $webRoot 'assets\figures') -Recurse -Force
$figSrcCount = @(Get-ChildItem -LiteralPath (Join-Path $app 'assets\figures') -Recurse -File).Count
$figDstCount = @(Get-ChildItem -LiteralPath (Join-Path $webRoot 'assets\figures') -Recurse -File).Count
if ($figSrcCount -ne $figDstCount) { throw "网页版配图复制不完整：源 $figSrcCount 张，包内 $figDstCount 张" }
if (Test-Path -LiteralPath (Join-Path $app 'assets\fonts')) {
  New-Item -ItemType Directory -Path (Join-Path $webRoot 'assets\fonts') -Force | Out-Null
  Get-ChildItem -LiteralPath (Join-Path $app 'assets\fonts') -File | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $webRoot 'assets\fonts') -Force
  }
}
$dataDir = Join-Path $app 'data'
if (Test-Path -LiteralPath $dataDir) {
  Copy-Item -LiteralPath $dataDir -Destination (Join-Path $webRoot 'data') -Recurse -Force
}
$vendorDir = Join-Path $app 'vendor'
if (Test-Path -LiteralPath $vendorDir) {
  Copy-Item -LiteralPath $vendorDir -Destination (Join-Path $webRoot 'vendor') -Recurse -Force
}

Copy-Item -LiteralPath (Join-Path $app 'docs\三位合一体与逆熵系统观.md') -Destination (Join-Path $webRoot 'docs\三位合一体与逆熵系统观.md') -Force

# 统一外壳：知识库不再作为独立单体进包，旧地址一律回工作台内 #knowledge
$knowledgeShim = @'
<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=../../index.html#knowledge"><title>解行相应已并入学业工作台</title></head><body style="font-family:system-ui,sans-serif;padding:32px;line-height:1.8"><p>解行相应已收进学业工作台内部视图，正在回到 <a href="../../index.html#knowledge">工作台 · 解行相应</a>。</p></body></html>
'@
Write-Utf8 (Join-Path $webRoot 'zones\knowledge\index.html') $knowledgeShim
Copy-Item -LiteralPath $buildSource -Destination (Join-Path $webRoot 'zones\build\index.html') -Force
$buildCompanion = Join-Path (Split-Path -Parent $buildSource) 'model-landscape.html'
Check-File $buildCompanion '建设区底层模型全景页' | Out-Null
Copy-Item -LiteralPath $buildCompanion -Destination (Join-Path $webRoot 'zones\build\model-landscape.html') -Force

Copy-Item -LiteralPath (Join-Path (Split-Path -Parent $buildSource) 'AI主题全景.html') -Destination (Join-Path $webRoot 'zones\build\AI主题全景.html') -Force

# 本科视图的模型图：只带 24 个 SVG，不再整包搬九个子台
$modelSvgDir = Join-Path $app 'zones\model-svg'
if (Test-Path -LiteralPath $modelSvgDir) {
  Copy-Item -LiteralPath $modelSvgDir -Destination (Join-Path $webRoot 'zones\model-svg') -Recurse -Force
}

Get-ChildItem -LiteralPath $toolboxSite -Force | Where-Object { $_.Name -notmatch '\.bak' -and $_.Name -notmatch '~$' } | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $webRoot 'zones\toolbox') -Recurse -Force
}

# 影子视图已并入主应用：不再复制 shadow/，避免同一内容两份

# 旧地址过渡页：M5D16 之前的外部书签不直接 404，逐个指回现行入口
$oldPaths = [ordered]@{
  'legacy/解行相应.html'    = '../zones/knowledge/index.html'
  'legacy/学业知识库.html'   = '../index.html#knowledge'
  '知识库/解行相应.html'     = '../index.html#knowledge'
  '知识库/index.html'        = '../index.html#knowledge'
  '总档案/index.html'        = '../index.html'
  '总档案/解行相应.html'     = '../index.html#knowledge'
  '总档案/学业知识库.html'   = '../index.html#knowledge'
  '应用/index.html'          = '../index.html'
  '工具箱/index.html'        = '../index.html#toolbox'
  '巧传成范/index.html'      = '../index.html#toolbox'
  '建设区/建设区.html'       = '../index.html#build'
  '建设区/index.html'        = '../index.html#build'
  '守中致通-手机版.html'      = 'index.html'
}
# 九个子台的旧书签：一律回工作台对应本科视图，不再保留独立页
$subtabRedirects = [ordered]@{
  '词汇台.html' = '../index.html#/subject/YY/vocab'
  '语法台.html' = '../index.html#/subject/YY/grammar'
  '古文台.html' = '../index.html#/subject/YW/guwen'
  '写作台.html' = '../index.html#/subject/YW/writing'
  '概念台.html' = '../index.html#/subject/SX/concept'
  '方法台.html' = '../index.html#/subject/SX/method'
  '实验台.html' = '../index.html#/subject/WL/experiment'
  '模型台.html' = '../index.html#/subject/SX/model'
  '实验模型台-v1.0.html' = '../index.html#/subject/SX/model'
}
foreach ($k in $subtabRedirects.Keys) {
  $oldPaths['子台/' + $k] = $subtabRedirects[$k]
}
foreach ($rel in $oldPaths.Keys) {
  $to = $oldPaths[$rel]
  $dir = Split-Path -Parent $rel
  if ($dir) { New-Item -ItemType Directory -Path (Join-Path $webRoot ($dir -replace '/', '\')) -Force | Out-Null }
  $page = "<!doctype html><html lang=""zh-CN""><head><meta charset=""utf-8""><meta name=""robots"" content=""noindex""><meta http-equiv=""refresh"" content=""0;url=$to""><title>入口已迁移</title></head><body><p>该地址已迁移到 <a href=""$to"">现行入口</a>。</p></body></html>"
  Write-Utf8 (Join-Path $webRoot ($rel -replace '/', '\')) $page
}

# M1：入口静态资源查询参数按构建产物内容哈希生成，避免手抬 ?v=
$webIndex = Join-Path $webRoot 'index.html'
function Update-AssetStamps {
  $html = Read-Utf8 $webIndex
  $stamp = [System.Text.RegularExpressions.MatchEvaluator]{
    param($m)
    $rel = $m.Groups['path'].Value
    if ($rel -match '^(?:https?:)?//' -or $rel.StartsWith('data:')) { return $m.Value }
    $assetPath = Join-Path $webRoot ($rel -replace '/', '\')
    if (-not (Test-Path -LiteralPath $assetPath)) { return $m.Value }
    $hash = (Get-FileHash -LiteralPath $assetPath -Algorithm SHA256).Hash.Substring(0, 8).ToLowerInvariant()
    return $m.Groups['pre'].Value + $rel + '?v=' + $hash + $m.Groups['suf'].Value
  }
  $html = [regex]::Replace($html, '(?<pre>(?<![\w-])(?:href|src)=")(?<path>[^"?]+)\?v=[^"]+(?<suf>")', $stamp)
  Write-Utf8 $webIndex $html
}
Update-AssetStamps

# 旧根路径 / 主题页路径改写。P0-1 后 DATA 与主逻辑已迁到 src/，必须等严处理同一组引用。
$mainRuntimeFiles = @($webIndex)
foreach ($rel in @('src\data.js', 'src\app.js', 'src\app-boot.js')) {
  $candidate = Join-Path $webRoot $rel
  if (Test-Path -LiteralPath $candidate) { $mainRuntimeFiles += $candidate }
}
foreach ($mainFile in $mainRuntimeFiles) {
  $t = Get-Content -LiteralPath $mainFile -Raw -Encoding UTF8
  $t = $t.Replace("'../知识库/解行相应.html'", "'zones/knowledge/index.html'")
  $t = $t.Replace("'../源/知识库/index.html'", "'zones/knowledge/index.html'")
  $t = $t.Replace("'../建设区/建设区.html'", "'zones/build/index.html'")
  $t = $t.Replace("'../源/建设区/建设区.html'", "'zones/build/index.html'")
  $t = $t.Replace("'../工具箱/index.html'", "'zones/toolbox/index.html'")
  $t = $t.Replace("'../工具链/巧传成范/site/index.html'", "'zones/toolbox/index.html'")
  $t = $t.Replace('"../子台数据/', '"zones/子台数据/')
  $t = $t.Replace("'../子台数据/", "'zones/子台数据/")
  $t = $t.Replace('"../子台/', '"zones/子台/')
  $t = $t.Replace("'../子台/", "'zones/子台/")
  [System.IO.File]::WriteAllText($mainFile, $t, (New-Object System.Text.UTF8Encoding($false)))
}

foreach ($rel in @('zones\build\index.html','zones\build\AI主题全景.html','zones\knowledge\index.html','zones\toolbox\index.html')) {
  $fp = Join-Path $webRoot $rel
  if (Test-Path -LiteralPath $fp) {
    $x = Get-Content -LiteralPath $fp -Raw -Encoding UTF8
    # 知识库源在“源/知识库”，到应用与子台是上两级；网页版在“zones/knowledge”，是上一级。
    $x = $x.Replace('../../应用/styles/', '../../styles/')
    $x = $x.Replace('../../应用/index.html', '../../index.html')
    $x = $x.Replace('../../子台/', '../子台/')
    $x = $x.Replace('../应用/index.html', '../../index.html')
    $x = $x.Replace('../应用/styles/', '../../styles/')
    $x = [regex]::Replace($x, '<br>生成命令：[^<]*', '')
    $x = [regex]::Replace($x, '可运行\s+[^<，。；]{2,140}?重新生', '可运行本地工程脚本重新生')
    $x = $x.Replace('产出物/台/_体检/', '本地工程/')
    $x = $x.Replace('产出物/台/学业工作台/', '本地工程/')
    $x = $x.Replace('（在 产出物/台/学业工作台 下）', '（在本地工程下）')
    $x = [regex]::Replace($x, '\.workbuddy/[A-Za-z0-9_./\-]*', '本地工程')
    [System.IO.File]::WriteAllText($fp, $x, (New-Object System.Text.UTF8Encoding($false)))
  }
}

# 知识库已改页内视图：旧单体的实时件空壳不再进包。
# 发布包隐私硬门禁：本机绝对路径必须为 0
$sanitizer = Join-Path $PSScriptRoot 'sanitize_release.py'
& python $sanitizer $webRoot
if ($LASTEXITCODE -ne 0) { throw "发布包隐私门禁失败：$webRoot 仍含本机绝对路径" }

# 脱敏会改写文件内容：戳必须在脱敏后重算，否则缓存键与文件内容对不上
Update-AssetStamps

$webCfg = [ordered]@{
  schema = 'workbench/v1'
  web = $true
  product = [ordered]@{
    name = $cfg.product.name
    displayName = $cfg.product.displayName
    nameEn = $cfg.product.nameEn
    shortName = $cfg.product.shortName
    version = $cfg.product.version
    stage = 'web-static'
    updated = $cfg.product.updated
    description = $cfg.product.description
    principle = $cfg.product.principle
  }
  paths = [ordered]@{
    appRoot = '.'
    versionFile = 'VERSION'
    healthFile = 'runtime/health.js'
  }
  zones = @()
  today = $cfg.today
  search = $cfg.search
  links = @{}
  webBuild = [ordered]@{
    builtAt = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
    note = '静态网页版；不包含本地配置、桌面启动参数、账号或凭据。'
  }
}
foreach ($z in $cfg.zones) {
  $zone = [ordered]@{}
  foreach ($k in @('id','order','name','displayName','nameEn','legacyName','role','color','colorSoft','version','form','description','openLabel','stats','statsNote','modules','does','doesNot')) {
    if ($null -ne $z.$k) { $zone[$k] = $z.$k }
  }
  $zone['entry'] = 'zones/' + $z.id + '/index.html'
  $zone['path'] = 'zones/' + $z.id + '/index.html'
  $webCfg.zones += $zone
}
$cfgJson = $webCfg | ConvertTo-Json -Depth 30
$cfgJs = "/* 守中致通 · 学业工作台 · 网页版配置（自动生成，勿手改）`r`n   源：config/workbench.json；仅保留网页所需字段`r`n   生成：$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')`r`n*/`r`nwindow.WORKBENCH =`r`n" + $cfgJson + ";`r`n"
Write-Utf8 (Join-Path $webRoot 'config\workbench.js') $cfgJs

$healthZones = @()
$zoneSources = [ordered]@{
  knowledge = (Join-Path $webRoot 'zones\knowledge\index.html')
  toolbox = (Join-Path $webRoot 'zones\toolbox\index.html')
  build = (Join-Path $webRoot 'zones\build\index.html')
}
foreach ($z in $webCfg.zones) {
  $src = $zoneSources[$z.id]
  if (-not $src -or -not (Test-Path -LiteralPath $src)) { throw "网页版缺少 $($z.id) 入口" }
  $item = Get-Item -LiteralPath $src
  $hash = (Get-FileHash -LiteralPath $src -Algorithm SHA256).Hash
  $healthZones += [ordered]@{
    id = $z.id
    name = $z.name
    version = $z.version
    entry = $z.entry
    path = $z.path
    exists = $true
    size = $item.Length
    hash = $hash
  }
}
$health = [ordered]@{
  ok = $true
  checkedAt = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
  appVersion = $version
  total = 3
  connected = 3
  web = $true
  note = '打包时校验，非运行时探测。'
  zones = $healthZones
}
$healthJson = $health | ConvertTo-Json -Depth 20
$healthJs = "/* 守中致通 · 网页版 · 打包时校验（自动生成，勿手改）`r`n   生成：$($health.checkedAt)`r`n*/`r`nwindow.WORKBENCH_HEALTH =`r`n" + $healthJson + ";`r`n"
Write-Utf8 (Join-Path $webRoot 'runtime\health.js') $healthJs
$healthAlias = [ordered]@{
  ok = $true
  appVersion = $version
  checkedAt = $health.checkedAt
  health = 'runtime/health.js'
  note = '兼容别名：新体检点是 runtime/health.js；本 JSON 仅用于旧监控探测。'
} | ConvertTo-Json -Depth 5
Write-Utf8 (Join-Path $webRoot 'runtime\health.json') $healthAlias


$publicReadme = @'
# 守中致通 · 学业工作台（网页版）

这是学业工作台的静态网页版，可安装到手机与电脑并从桌面/主屏幕独立打开。入口是 `index.html`，一个总装面 + 三位能力域：

- 解行相应（产品：学业知识库）：学什么
- 巧传成范（产品：巧传成范 / 工具箱）：怎么做
- 法依程式（产品：建设区 / AI 主题全景）：怎么建

本包不包含账号、密码、域名、证书、托管配置或本机启动脚本。三位以副本形式放在 `zones/` 下，原件未被修改。网页版状态是打包时校验，不是运行时探测。

## 本版变更（__VERSION__）

- **前台零编号与接续**：可见界面不再显示编号牌，编号只留在后端与地址；总览「继续上次」回到上次页面与滚动位置，必背原文与真实题库接入阅读条。
- **学情上传识别**：学情页可拖拽或选择任意文件；课表（CSV/TSV/XLSX）保存为每周课表并可按周排进今日课表，课堂转写（TXT/MD/DOCX/PDF）识别科目章节、记为已上课堂并更新该科在学进度，周报 JSON 兼容导入。
- **学习进度优先**：解行相应记住六科正在学的章节/小节并优先打开，默认数学/生物第 4 章、物理/化学第 3 章、语文第 4 单元、英语第 4 单元。
- **语言科必背与模板**：语文、英语优先展示必背内容与模板入口，必背区顶部新增「模板速达」。
- **离线本地朗读**：本机音色优先、按句分段顺序朗读、点读/读选中与当前段落高亮，音频与音效全部本地化。
- **契约与许可**：`contracts/line-integration.json` 属于源仓工程契约，由 `check-engineering-contract` 在打包前校验，不随网页包发布，运行时不需要；`vendor/katex/LICENSE` 随包保留。

## 安装与离线

- 手机浏览器（Safari / Chrome / Edge）打开站点，选择「添加到主屏幕 / 安装应用」，以独立窗口运行。
- 电脑浏览器（Edge / Chrome）打开站点，地址栏或菜单选择「安装应用」；也可继续用本地 `启动学业工作台.cmd` 以独立窗口启动。
- `manifest.webmanifest` + `sw.js` 提供离线应用壳与运行时缓存：首次访问只预缓存应用壳（入口 HTML 及其引用的脚本/样式、manifest 与 VERSION），不预载约 10.6 MiB 配图库；浏览过的页面数据、专题与配图按需进入 `szt-shell-<版本>` 缓存（上限 420 条），断网可打开工作台和已访问内容；联网时后台更新，版本切换清理旧缓存。
- 首次使用语音等浏览器能力时仍需按浏览器提示授权；离线时不可用的网络能力会自动退回本地文字交互。

## 地址与兼容

- 解行相应地址：`zones/knowledge/index.html` 只放过渡页，正文在工作台 `index.html#knowledge`。
- 旧地址 `legacy/`、`知识库/`、`子台/` 一律放过渡页，自动跳回工作台对应视图。
- 旧手机版书签 `守中致通-手机版.html` 保留过渡页，自动回到 `index.html`；现行手机入口就是工作台本身。
- 影子视图已取消：同一份板块与卡片只保留工作台内一处，不再打 `shadow/`。
- 体检点：以 `runtime/health.js` 为准；`runtime/health.json` 为兼容别名。

## 隐私

- 打包时已扫描并清除 Windows 本机绝对路径；包内 `[A-Z]:\` 计数必须为 0。
- 发布包只含静态文件，不含账号、密钥、数据库或服务端配置。
- 学情页上传的课表、课堂转写与周报只在浏览器本地读取，不上传服务器；识别结果写入本机 `localStorage`（课堂记录可能含原文姓名等，建议课前自行脱敏），清除浏览器站点数据即清除。
'@
$publicReadme = $publicReadme.Replace('__VERSION__', $version)
Write-Utf8 (Join-Path $webRoot 'README.md') $publicReadme

if (-not (Test-Path -LiteralPath $releaseRoot)) { New-Item -ItemType Directory -Path $releaseRoot -Force | Out-Null }
$builtAt = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
$sums = @()
foreach ($f in (Get-ChildItem -LiteralPath $webRoot -Recurse -File | Sort-Object FullName)) {
  if ($f.Name -eq 'SHA256SUMS.txt') { continue }
  $rel = $f.FullName.Substring($webRoot.Length + 1).Replace('\','/')
  $sums += ((Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash.ToLower() + '  ' + $rel)
}
Write-Utf8 (Join-Path $webRoot 'SHA256SUMS.txt') (($sums -join "`n") + "`n")

$hygiene = Join-Path $PSScriptRoot 'check-release-hygiene.py'
& python $hygiene $webRoot
if ($LASTEXITCODE -ne 0) { throw "发布卫生门禁失败：$webRoot 存在隐私残留、临时文件、0 字节文件或本地引用断链" }

$zipName = ''
$zipPath = ''
$zipHash = ''
if ($WithHandoff) {
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $zipName = "守中致通-v$version-上线包-$(Get-Date -Format 'yyyyMMdd').zip"
  $zipPath = Join-Path $releaseRoot $zipName
  if (Test-Path -LiteralPath $zipPath) { Remove-Item -LiteralPath $zipPath -Force }
  [System.IO.Compression.ZipFile]::CreateFromDirectory($webRoot, $zipPath, [System.IO.Compression.CompressionLevel]::Optimal, $false)
  $zipHash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLower()
}

if ($WithHandoff) {
$handoff = @"
# 守中致通 · 学业工作台 上线交接

- 版本：$version
- 打包时间：$builtAt
- 上线包：$zipPath
- 上线包 SHA256：$zipHash
- 线上地址：https://centeredflow.traesite.cn/（TRAE 托管）
- 可上传内容：上线包解压后的根目录（等价于网页版目录内全部文件），入口 index.html
- 三位路由：zones/toolbox/index.html、zones/build/index.html 为页内核；知识库回 index.html#knowledge
- 建设区扩展：zones/build/model-landscape.html（由 AI 主题全景顶栏与模型对照节进入）
- 网页版状态：打包时校验 3/3；不是运行时探测
- 体检点：runtime/health.js 为准；runtime/health.json 为兼容别名
- 包内校验：SHA256SUMS.txt 覆盖除自身外的全部文件

## 本版改动（$version）

1. 前台零编号与接续：总览新增「继续上次」并恢复原滚动位置；必背原文与真实题库接入阅读条；可见编号牌清除，编号只留后端与地址。
2. 学情上传识别与学习进度：学情页新增任意格式上传/拖拽识别（课表保存为周课表并可排进今日课表，课堂转写识别科目章节并记为已上课堂、更新在学进度，周报 JSON 兼容导入），解行相应默认打开六科正在学的章节/小节。
3. 语文/英语优先展示必背与模板，必背区顶部新增「模板速达」；必背与配乐、音效、朗读音频全部本地化。
4. 离线本地朗读：本机音色优先、按句分段顺序朗读、点读/读选中、当前段落高亮，支持暂停/继续/停止。
5. 全站可读性下限 12px、支持基本侧栏/顶栏收起展开；全局面板布局支持空白处拖动排序、收起与按组持久化。契约与许可：`contracts/line-integration.json` 为源仓校验契约，不随网页包发布；`vendor/katex/LICENSE` 随包保留。
6. 发布：`build-web.ps1 -WithHandoff` 生成网页版、上线交接与当前版本 zip；发布卫生门禁要求 0 隐私残留、0 临时文件、0 本地断链。

## 给 TRAE / 静态托管

1. 解压上线包，把根目录内全部文件作为站点根目录上传（等价于上传网页版目录内的全部文件）。
2. 保留目录结构，不要只上传 index.html；不要多套一层网页版目录；sw.js 与 manifest.webmanifest 必须在站点根可访问。
3. 需要 HTTPS 与正确 MIME；Service Worker、安装到主屏幕与离线缓存依赖 HTTPS（localhost 除外）。
4. 纯静态包，不需要 Node、数据库、重写规则或构建命令；构建产物就是当前目录。
5. 上传后先打开 /VERSION 确认返回 $version，再打开 /index.html 与移动端主屏幕安装验证；若仍看到旧版先排查 CDN/浏览器缓存。

## 上线前必须确认

1. 访问范围：建议先做私有访问或密码保护；知识库含教材原文、题目与来源元数据，公开访问前确认版权与隐私边界。
2. 音频来源：`assets/audio/recite/` 下语文必背 16 篇朗读为 AI 合成语音（青年男声，`text_to_audio_plus` / `edge-tts`），来源、时长与哈希登记在 `assets/audio/LICENSE.json`；公开部署前复核生成平台内容条款。
3. 本机路径：打包时已扫描并清除本机绝对路径；公开包内不应出现盘符路径。
3. 工具箱密码面板：数据只应留在访问者浏览器，不应上传服务器；上线前确认没有默认密码、演示数据或调试数据。
4. 域名与备案：域名、DNS、备案、证书、托管账号由你或 TRAE 持有和操作；本包不包含这些凭据。
5. 不要上传应用、发布、原始产品目录或任何本地配置文件；只上传网页版的内容或上线包解压后的内容。

## 边界

- 本包是静态发布包，不含运行时服务端探测；health 是打包时校验快照。
- 影子视图已取消（不再生成 shadow/）；旧 legacy/ 与 知识库/ 入口只放过渡页，不复制旧单体。
- 真实题库按需加载：题库清单在 data/quiz-index.js，题目在 data/quiz/ 分片，导引公式库在 vendor/katex/；自产题隔离在 content/quarantine/quiz/，不打包、不回流。

## 验收

- 打开 /VERSION：应返回 $version。
- 打开 /index.html：页脚显示 V$version；桌面端 Edge/Chrome 可安装应用；本地启动器仍以独立应用窗口打开。
- 手机访问：窄屏出现抽屉导航按钮；侧栏不占首屏；可添加到主屏幕，独立窗口无浏览器地址栏。
- 离线：首次完整打开后断网刷新仍能进入工作台；恢复联网后内容后台更新。
- 体检点：显示 3/3（打包时校验）；计数以 status.json 为准；真实题库按需分片，自产题隔离。
"@
Write-Utf8 (Join-Path $releaseRoot '上线交接.md') $handoff
} else {
  $handoffPath = Join-Path $releaseRoot '上线交接.md'
  if (Test-Path -LiteralPath $handoffPath) { Remove-Item -LiteralPath $handoffPath -Force }
}

$size = (Get-ChildItem -LiteralPath $webRoot -Recurse -File | Measure-Object -Property Length -Sum).Sum
Write-Host "OK  网页版已生成：$webRoot"
if ($WithHandoff) { Write-Host "OK  已生成上线包：$zipPath（SHA256=$zipHash）与上线交接.md" }
else { Write-Host "NOTE 本轮只生成网页版；未生成交接说明或上线包，等用户明确要求。" }
Write-Host ("OK  文件数={0}  大小={1:N1} MB  版本={2}" -f (Get-ChildItem -LiteralPath $webRoot -Recurse -File).Count, ($size / 1MB), $version)
Write-Host "NOTE 交付时只上传「网页版」内容或上线包解压后的根目录；不要上传应用、发布或原始产品目录。"
