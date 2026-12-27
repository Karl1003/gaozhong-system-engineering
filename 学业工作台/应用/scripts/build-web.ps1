param([switch]$WithHandoff, [switch]$KeepExistingHandoff, [string]$PortalUrl = '', [string]$PortalLabel = '', [string]$InstallerPath = '')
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
  $dir = Split-Path -Parent $path
  if ($dir -and -not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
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
function Esc-Html([string]$s) {
  return [System.Net.WebUtility]::HtmlEncode([string]$s)
}
function Assert-SiteRelativePath([string]$p, [string]$label) {
  if ([string]::IsNullOrWhiteSpace($p)) { throw "站点清单缺路径：$label" }
  if ($p.StartsWith('/') -or $p.StartsWith('\') -or $p -match '^[A-Za-z]:') { throw "站点路径必须为站点内相对路径：$label=$p" }
  if ($p -match '(^|[\\/])\.\.([\\/]|$)') { throw "站点路径不得越出站点根：$label=$p" }
}

$versionPath = Join-Path $app 'VERSION'
$configPath = Join-Path $app 'config\workbench.json'
$version = (Read-Utf8 $versionPath).Trim()
$displayVersion = 'v' + ($version -replace '-.*$', '')
$semver = ($version -split '-')[0]
$installerName = "守中致通-$semver-setup.exe"
$installerCandidates = @()
if ($InstallerPath) { $installerCandidates += $InstallerPath }
$installerCandidates += (Join-Path (Join-Path $releaseRoot '桌面安装包') $installerName)
$installerCandidates += (Join-Path (Join-Path $env:TEMP 'shouzhong-desktop-dist') $installerName)
$installerSrc = $installerCandidates | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
$cfg = Read-Utf8 $configPath | ConvertFrom-Json
if ($cfg.product.version -ne $version) { throw "版本不一致：VERSION=$version，workbench.json=$($cfg.product.version)" }
if (-not $cfg.zones -or $cfg.zones.Count -ne 3) { throw '配置必须正好 3 个区' }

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

$sitesPath = Join-Path $app 'contracts\sites.json'
Check-File $sitesPath '一源多站清单 contracts/sites.json' | Out-Null
$sitesCfg = Read-Utf8 $sitesPath | ConvertFrom-Json
if ($sitesCfg.schema -ne 'workbench/sites/v1') { throw "sites.json schema 必须为 workbench/sites/v1，当前=$($sitesCfg.schema)" }
if (-not $sitesCfg.portal -or -not $sitesCfg.portal.id) { throw 'sites.json 缺少 portal' }
$sites = @($sitesCfg.sites | Sort-Object { [int]$_.order })
if ($sites.Count -lt 2) { throw "sites.json 至少需要 2 个子站，当前=$($sites.Count)" }
$siteIds = @{}
$siteOrders = @{}
$siteByPath = @{}
foreach ($s in $sites) {
  if (-not $s.id -or -not $s.name -or -not $s.entry -or -not $s.path) { throw 'sites.json 子站字段不完整（id/name/entry/path）' }
  Assert-SiteRelativePath ([string]$s.path) "sites.$($s.id).path"
  Assert-SiteRelativePath ([string]$s.entry) "sites.$($s.id).entry"
  if ($siteIds.ContainsKey($s.id)) { throw "sites.json id 重复：$($s.id)" }
  $siteIds[$s.id] = $true
  if ($siteOrders.ContainsKey([string]$s.order)) { throw "sites.json order 重复：$($s.order)" }
  $siteOrders[[string]$s.order] = $true
  $entryPath = [string]$s.entry
  if (-not $entryPath.EndsWith('/index.html')) { throw "sites.$($s.id).entry 必须指向 index.html（当前：$entryPath）" }
  if (-not $entryPath.StartsWith(([string]$s.path).TrimEnd('/') + '/')) { throw "sites.$($s.id).entry 必须位于 path 内" }
  $srcPath = Resolve-AppPath ([string]$s.source)
  if (-not (Test-Path -LiteralPath $srcPath)) { throw "sites.$($s.id) 源目录不存在：$srcPath" }
  $siteByPath[$s.id] = $s
}
if (-not $siteByPath.ContainsKey('lab')) { throw 'sites.json 必须包含 lab 子站（实验室独立分享）' }
$changelog = @($sitesCfg.changelog)
if (-not $changelog.Count) { throw 'sites.json 缺少 changelog（上线总站版本变更说明）' }
if ([string]$changelog[0].version -ne $version) { throw "changelog 最新条必须对应当前版本 $version，当前=$([string]$changelog[0].version)" }
foreach ($c in $changelog) {
  if (-not $c.version -or -not $c.title -or -not @($c.items).Count) { throw 'changelog 每条必须含 version/title/items' }
}
function Get-ChangelogHtml($items) {
  $html = ''
  foreach ($c in @($items)) {
    $li = (@($c.items) | ForEach-Object { '<li>' + (Esc-Html ([string]$_)) + '</li>' }) -join ''
    $html += '<section class="chg"><div class="chg-head"><b>' + (Esc-Html ([string]$c.version)) + '</b><span>' + (Esc-Html ([string]$c.date)) + '</span></div><h3>' + (Esc-Html ([string]$c.title)) + '</h3><ul>' + $li + '</ul></section>'
  }
  return $html
}
$changelogHtml = Get-ChangelogHtml $changelog
$changelogMd = (@($changelog | ForEach-Object {
  $head = '### ' + $_.version + ' · ' + $_.date + ' — ' + $_.title
  $body = (@($_.items) | ForEach-Object { '- ' + [string]$_ }) -join "`n"
  return $head + "`n`n" + $body
}) -join "`n`n")
$shimRetire = [ordered]@{
  file = 'sw.js'
  status = 'active'
  criteria = @(
    '根目录 sw.js 垫片自首次随包上线起至少部署满两周',
    '旧根作用域 PWA 流量连续 14 天为 0（托管平台统计或可观测日志）',
    '至少跨过两个完整发布版本，且确认无旧根缓存设备滞留'
  )
  action = '三项同时满足后，才由发布流程删除根 sw.js 并同步移除本验收项；缺少流量证据时继续保留'
}

if ($PortalUrl -and $PortalUrl -notmatch '^(https?://[^"''<>\s]+|(?:\.\.?/|/)[^"''<>\s]*)$') { throw "PortalUrl 只接受 http(s) 绝对地址或站内相对路径：$PortalUrl" }
if ($PortalLabel -match '[<>"'']') { throw 'PortalLabel 不得包含 HTML 标签或引号' }
$portalBackHref = if ($PortalUrl) { $PortalUrl } else { '../index.html' }
$portalBackHrefAttr = Esc-Html $portalBackHref
$portalLabelWb = if ($PortalLabel) { $PortalLabel } else { '← 返回总站' }
$portalLabelLab = if ($PortalLabel) { $PortalLabel } else { '← 守中致通' }
$portalLabelTools = if ($PortalLabel) { $PortalLabel } else { '← 总站' }
$builtAt = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'

if (Test-Path -LiteralPath $webRoot) {
  $resolvedWeb = (Resolve-Path -LiteralPath $webRoot).Path
  if ($resolvedWeb -ne $webRoot) { throw "网页版目录解析异常：$resolvedWeb" }
  Remove-Item -LiteralPath $webRoot -Recurse -Force
}
New-Item -ItemType Directory -Path $webRoot -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $webRoot 'assets') -Force | Out-Null
foreach ($name in @('app-icon-192.png', 'app-icon-512.png', 'app-icon.ico')) {
  $assetSrc = Join-Path $app "assets\$name"
  Check-File $assetSrc "站点图标 $name" | Out-Null
  Copy-Item -LiteralPath $assetSrc -Destination (Join-Path $webRoot "assets\$name") -Force
}
Copy-Item -LiteralPath $versionPath -Destination (Join-Path $webRoot 'VERSION') -Force

$desktopHref = ''
$desktopLabel = ''
$desktopSize = ''
if ($installerSrc) {
  $downloadDir = Join-Path $webRoot 'download'
  New-Item -ItemType Directory -Path $downloadDir -Force | Out-Null
  Copy-Item -LiteralPath $installerSrc -Destination (Join-Path $downloadDir $installerName) -Force
  $desktopHref = 'download/' + $installerName
  $desktopSize = ([math]::Round((Get-Item -LiteralPath $installerSrc).Length / 1MB, 1)).ToString('0.0') + ' MB'
  $desktopLabel = '安装 Windows 桌面版（' + $desktopSize + '）'
} else {
  Write-Host "WARN 未找到桌面安装包（$installerName）；网页版暂不显示「安装软件」入口。先运行 scripts/build-desktop.ps1 或放入 发布/桌面安装包。"
}

# ── 1. 总站（母站）──────────────────────────────────────────────
$portalTplPath = Join-Path $app 'portal\index.html'
Check-File $portalTplPath '总站模板 portal/index.html' | Out-Null
$portalTpl = Read-Utf8 $portalTplPath
$portalSwPath = Join-Path $app 'portal\sw.js'
Check-File $portalSwPath '根 Service Worker 注销垫片模板 portal/sw.js' | Out-Null
Copy-Item -LiteralPath $portalSwPath -Destination (Join-Path $webRoot 'sw.js') -Force

function Get-SiteCardsHtml($siteList) {
  $cards = @()
  foreach ($s in $siteList) {
    $tags = (@($s.tags) | Where-Object { $_ } | ForEach-Object { '<span class="tag">' + (Esc-Html ([string]$_)) + '</span>' }) -join ''
    $orderText = ([int]$s.order).ToString('00')
    $accent = if ($s.accent) { Esc-Html ([string]$s.accent) } else { '#7cc8ff' }
    $badge = Esc-Html ([string]$s.badge)
    $name = Esc-Html ([string]$s.name)
    $tagline = Esc-Html ([string]$s.tagline)
    $desc = Esc-Html ([string]$s.description)
    $href = './' + [string]$s.entry
    $copyRel = './' + ([string]$s.path).TrimEnd('/') + '/'
    $cards += @"
<article class="site-card" style="--accent: $accent" data-site-id="$([string]$s.id)">
  <div class="site-card-top"><span class="site-order">$orderText</span><span class="site-badge">$badge</span></div>
  <h3>$name</h3>
  <p class="site-tagline">$tagline</p>
  <p class="site-desc">$desc</p>
  <div class="site-tags">$tags</div>
  <div class="site-actions">
    <a class="site-enter" href="$href">进入子站 <span>→</span></a>
    <button class="site-copy" type="button" data-copy-site="$copyRel" title="复制这个子站的完整链接">复制链接</button>
  </div>
</article>
"@
  }
  return ($cards -join "`r`n")
}

$primarySite = $sites | Select-Object -First 1
$labSite = $siteByPath['lab']
$portalHtml = $portalTpl
$portalHtml = $portalHtml.Replace('__VERSION__', $version)
$portalHtml = $portalHtml.Replace('__DISPLAY_VERSION__', $displayVersion)
$portalHtml = $portalHtml.Replace('__BUILT_AT__', $builtAt)
$portalHtml = $portalHtml.Replace('__SITE_COUNT__', [string]$sites.Count)
$portalHtml = $portalHtml.Replace('__SITE_CARDS__', (Get-SiteCardsHtml $sites))
$portalHtml = $portalHtml.Replace('__PRIMARY_NAME__', (Esc-Html ([string]$primarySite.name)))
$portalHtml = $portalHtml.Replace('__PRIMARY_HREF__', [string]$primarySite.entry)
$portalHtml = $portalHtml.Replace('__LAB_HREF__', [string]$labSite.entry)
$portalHtml = $portalHtml.Replace('__CHANGELOG_HTML__', $changelogHtml)
$desktopHrefAttr = Esc-Html $desktopHref
$desktopTopHtml = if ($installerSrc) { '<a class="top-link top-download" href="' + $desktopHrefAttr + '" download>安装软件 ↓</a>' } else { '' }
$desktopBtnHtml = if ($installerSrc) { '<a class="btn desktop-download" href="' + $desktopHrefAttr + '" download><span>⤓</span>' + (Esc-Html $desktopLabel) + '</a>' } else { '' }
$portalHtml = $portalHtml.Replace('__DESKTOP_INSTALL_TOP__', $desktopTopHtml)
$portalHtml = $portalHtml.Replace('__DESKTOP_INSTALL_BUTTON__', $desktopBtnHtml)
Write-Utf8 (Join-Path $webRoot 'index.html') $portalHtml

$portalManifest = [ordered]@{
  id = './'
  name = '守中致通 · 运营总站'
  short_name = '守中致通'
  description = '守中致通一源多站总站：学业工作台、实验室与巧传成范子站入口。'
  lang = 'zh-CN'
  start_url = './index.html'
  scope = './'
  display = 'standalone'
  display_override = @('standalone', 'minimal-ui')
  background_color = '#071019'
  theme_color = '#071019'
  icons = @(
    [ordered]@{ src = 'assets/app-icon-192.png'; sizes = '192x192'; type = 'image/png'; purpose = 'any' },
    [ordered]@{ src = 'assets/app-icon-512.png'; sizes = '512x512'; type = 'image/png'; purpose = 'any' }
  )
}
Write-Utf8 (Join-Path $webRoot 'manifest.webmanifest') (($portalManifest | ConvertTo-Json -Depth 10) + "`r`n")

# 旧根地址过渡页：统一指到 workbench 子站，旧书签不 404
$subtabRedirects = [ordered]@{
  '词汇台.html' = '../workbench/index.html#/subject/YY/vocab'
  '语法台.html' = '../workbench/index.html#/subject/YY/grammar'
  '古文台.html' = '../workbench/index.html#/subject/YW/guwen'
  '写作台.html' = '../workbench/index.html#/subject/YW/writing'
  '概念台.html' = '../workbench/index.html#/subject/SX/concept'
  '方法台.html' = '../workbench/index.html#/subject/SX/method'
  '实验台.html' = '../workbench/index.html#/subject/WL/experiment'
  '模型台.html' = '../workbench/index.html#/subject/SX/model'
  '实验模型台-v1.0.html' = '../workbench/index.html#/subject/SX/model'
}
$oldPaths = [ordered]@{
  'legacy/解行相应.html' = '../workbench/index.html#knowledge'
  'legacy/学业知识库.html' = '../workbench/index.html#knowledge'
  '知识库/解行相应.html' = '../workbench/index.html#knowledge'
  '知识库/index.html' = '../workbench/index.html#knowledge'
  '总档案/index.html' = '../workbench/index.html'
  '总档案/解行相应.html' = '../workbench/index.html#knowledge'
  '总档案/学业知识库.html' = '../workbench/index.html#knowledge'
  '应用/index.html' = '../workbench/index.html'
  '工具箱/index.html' = '../workbench/index.html#toolbox'
  '巧传成范/index.html' = '../workbench/index.html#toolbox'
  '建设区/建设区.html' = '../workbench/index.html#build'
  '建设区/index.html' = '../workbench/index.html#build'
  '守中致通-手机版.html' = 'workbench/index.html'
  'zones/knowledge/index.html' = '../../workbench/index.html#knowledge'
  'zones/toolbox/index.html' = '../../workbench/index.html#toolbox'
  'zones/build/index.html' = '../../workbench/index.html#build'
  'zones/build/AI主题全景.html' = '../../../workbench/index.html#build'
}
foreach ($k in $subtabRedirects.Keys) { $oldPaths['子台/' + $k] = $subtabRedirects[$k] }
foreach ($rel in $oldPaths.Keys) {
  $to = $oldPaths[$rel]
  $toAttr = Esc-Html $to
  $page = "<!doctype html><html lang=""zh-CN""><head><meta charset=""utf-8""><meta name=""robots"" content=""noindex""><link rel=""canonical"" href=""$toAttr""><meta http-equiv=""refresh"" content=""0;url=$toAttr""><title>入口已迁移</title></head><body><p>该地址已迁移到 <a href=""$toAttr"">现行入口</a>。</p></body></html>"
  Write-Utf8 (Join-Path $webRoot ($rel -replace '/', '\')) $page
}

# ── 2. 工作台子站 ──────────────────────────────────────────────
$wbRoot = Join-Path $webRoot 'workbench'
New-Item -ItemType Directory -Path $wbRoot -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $wbRoot 'assets') -Force | Out-Null
foreach ($assetDirName in @('audio','lab-icons','symbols')) {
  $assetSrcDir = Join-Path $app "assets\$assetDirName"
  if (Test-Path -LiteralPath $assetSrcDir) {
    $assetDstDir = Join-Path $wbRoot "assets\$assetDirName"
    New-Item -ItemType Directory -Path $assetDstDir -Force | Out-Null
    Get-ChildItem -LiteralPath $assetSrcDir -Force | ForEach-Object {
      Copy-Item -LiteralPath $_.FullName -Destination $assetDstDir -Recurse -Force
    }
    $assetSrcCount = @(Get-ChildItem -LiteralPath $assetSrcDir -Recurse -File).Count
    $assetDstCount = @(Get-ChildItem -LiteralPath $assetDstDir -Recurse -File).Count
    if ($assetSrcCount -ne $assetDstCount) { throw "工作台资源复制不完整：assets/$assetDirName 源 $assetSrcCount 个，包内 $assetDstCount 个" }
  }
}
New-Item -ItemType Directory -Path (Join-Path $wbRoot 'config') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $wbRoot 'runtime') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $wbRoot 'zones') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $wbRoot 'zones\knowledge') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $wbRoot 'zones\toolbox') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $wbRoot 'zones\build') -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $wbRoot 'docs') -Force | Out-Null

Copy-Item -LiteralPath (Join-Path $app 'index.html') -Destination (Join-Path $wbRoot 'index.html') -Force
Copy-Item -LiteralPath $versionPath -Destination (Join-Path $wbRoot 'VERSION') -Force
Copy-Item -LiteralPath (Join-Path $app 'manifest.webmanifest') -Destination (Join-Path $wbRoot 'manifest.webmanifest') -Force
$swSrc = Join-Path $app 'sw.js'
Check-File $swSrc 'Service Worker 离线缓存脚本' | Out-Null
Copy-Item -LiteralPath $swSrc -Destination (Join-Path $wbRoot 'sw.js') -Force
Copy-Item -LiteralPath (Join-Path $app 'assets\app-icon.ico') -Destination (Join-Path $wbRoot 'favicon.ico') -Force
Get-ChildItem -LiteralPath (Join-Path $app 'config') -File | Where-Object { $_.Extension -in '.js', '.css', '.json' } | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination (Join-Path (Join-Path $wbRoot 'config') $_.Name) -Force
}
New-Item -ItemType Directory -Path (Join-Path $wbRoot 'styles') -Force | Out-Null
Get-ChildItem -LiteralPath (Join-Path $app 'styles') -File | Where-Object { $_.Extension -in '.css', '.js' } | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $wbRoot 'styles') -Force
}
$srcDir = Join-Path $app 'src'
if (Test-Path -LiteralPath $srcDir) {
  New-Item -ItemType Directory -Path (Join-Path $wbRoot 'src') -Force | Out-Null
  Get-ChildItem -LiteralPath $srcDir -Recurse -File | Where-Object { $_.Extension -eq '.js' } | ForEach-Object {
    $rel = $_.FullName.Substring($srcDir.Length).TrimStart('\')
    $dest = Join-Path (Join-Path $wbRoot 'src') $rel
    New-Item -ItemType Directory -Path (Split-Path -Parent $dest) -Force | Out-Null
    Copy-Item -LiteralPath $_.FullName -Destination $dest -Force
  }
}
foreach ($name in @('app-icon-192.png', 'app-icon-512.png')) {
  $assetSrc = Join-Path $app "assets\$name"
  Check-File $assetSrc "网页图标 $name" | Out-Null
  Copy-Item -LiteralPath $assetSrc -Destination (Join-Path $wbRoot "assets\$name") -Force
}
if (-not (Test-Path -LiteralPath (Join-Path $app 'assets\figures'))) { throw '缺少应用配图目录：assets/figures' }
Copy-Item -LiteralPath (Join-Path $app 'assets\figures') -Destination (Join-Path $wbRoot 'assets\figures') -Recurse -Force
$figSrcCount = @(Get-ChildItem -LiteralPath (Join-Path $app 'assets\figures') -Recurse -File).Count
$figDstCount = @(Get-ChildItem -LiteralPath (Join-Path $wbRoot 'assets\figures') -Recurse -File).Count
if ($figSrcCount -ne $figDstCount) { throw "工作台配图复制不完整：源 $figSrcCount 张，包内 $figDstCount 张" }
if (Test-Path -LiteralPath (Join-Path $app 'assets\fonts')) {
  New-Item -ItemType Directory -Path (Join-Path $wbRoot 'assets\fonts') -Force | Out-Null
  Get-ChildItem -LiteralPath (Join-Path $app 'assets\fonts') -File | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $wbRoot 'assets\fonts') -Force
  }
}
$dataDir = Join-Path $app 'data'
if (Test-Path -LiteralPath $dataDir) {
  Copy-Item -LiteralPath $dataDir -Destination (Join-Path $wbRoot 'data') -Recurse -Force
}
$vendorDir = Join-Path $app 'vendor'
if (Test-Path -LiteralPath $vendorDir) {
  Copy-Item -LiteralPath $vendorDir -Destination (Join-Path $wbRoot 'vendor') -Recurse -Force
}
Copy-Item -LiteralPath (Join-Path $app 'docs\三位合一体与逆熵系统观.md') -Destination (Join-Path $wbRoot 'docs\三位合一体与逆熵系统观.md') -Force

$knowledgeShim = @'
<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=../../index.html#knowledge"><title>解行相应已并入学业工作台</title></head><body style="font-family:system-ui,sans-serif;padding:32px;line-height:1.8"><p>解行相应已收进学业工作台内部视图，正在回到 <a href="../../index.html#knowledge">工作台 · 解行相应</a>。</p></body></html>
'@
Write-Utf8 (Join-Path $wbRoot 'zones\knowledge\index.html') $knowledgeShim
Copy-Item -LiteralPath $buildSource -Destination (Join-Path $wbRoot 'zones\build\index.html') -Force
$buildCompanion = Join-Path (Split-Path -Parent $buildSource) 'model-landscape.html'
Check-File $buildCompanion '建设区底层模型全景页' | Out-Null
Copy-Item -LiteralPath $buildCompanion -Destination (Join-Path $wbRoot 'zones\build\model-landscape.html') -Force
Copy-Item -LiteralPath (Join-Path (Split-Path -Parent $buildSource) 'AI主题全景.html') -Destination (Join-Path $wbRoot 'zones\build\AI主题全景.html') -Force
$modelSvgDir = Join-Path $app 'zones\model-svg'
if (Test-Path -LiteralPath $modelSvgDir) {
  Copy-Item -LiteralPath $modelSvgDir -Destination (Join-Path $wbRoot 'zones\model-svg') -Recurse -Force
}
$labSource = Join-Path $app 'zones\lab'
if (Test-Path -LiteralPath $labSource) {
  Copy-Item -LiteralPath $labSource -Destination (Join-Path $wbRoot 'zones\lab') -Recurse -Force
}
Get-ChildItem -LiteralPath $toolboxSite -Force | Where-Object { $_.Name -notmatch '\.bak' -and $_.Name -notmatch '~$' } | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $wbRoot 'zones\toolbox') -Recurse -Force
}

$wbIndex = Join-Path $wbRoot 'index.html'
function Update-AssetStamps([string]$indexFile, [string]$siteRoot) {
  $html = Read-Utf8 $indexFile
  $stamp = [System.Text.RegularExpressions.MatchEvaluator]{
    param($m)
    $rel = $m.Groups['path'].Value
    if ($rel -match '^(?:https?:)?//' -or $rel.StartsWith('data:')) { return $m.Value }
    $assetPath = Join-Path $siteRoot ($rel -replace '/', '\')
    if (-not (Test-Path -LiteralPath $assetPath)) { return $m.Value }
    $hash = (Get-FileHash -LiteralPath $assetPath -Algorithm SHA256).Hash.Substring(0, 8).ToLowerInvariant()
    return $m.Groups['pre'].Value + $rel + '?v=' + $hash + $m.Groups['suf'].Value
  }
  $html = [regex]::Replace($html, '(?<pre>(?<![\w-])(?:href|src)=")(?<path>[^"?]+)\?v=[^"]+(?<suf>")', $stamp)
  Write-Utf8 $indexFile $html
}

$mainRuntimeFiles = @($wbIndex)
foreach ($rel in @('src\data.js', 'src\app.js', 'src\app-boot.js')) {
  $candidate = Join-Path $wbRoot $rel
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

foreach ($rel in @('zones\build\index.html','zones\build\AI主题全景.html','zones\knowledge\index.html','zones\toolbox\index.html','zones\lab\演示总台.html','zones\lab\实验目录.html')) {
  $fp = Join-Path $wbRoot $rel
  if (Test-Path -LiteralPath $fp) {
    $x = Get-Content -LiteralPath $fp -Raw -Encoding UTF8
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

# 工作台子站返回总站入口（只注入构建产物，不改源 index.html）
$wbIndexHtml = Read-Utf8 $wbIndex
$wbBackCss = '<style>.portal-back{display:flex;align-items:center;gap:6px;margin:8px 12px 2px;padding:6px 10px;border:1px solid rgba(124,200,255,.22);border-radius:6px;background:rgba(124,200,255,.07);color:var(--muted,#8fa8bd);font-size:12px;text-decoration:none;line-height:1.4}.portal-back:hover{color:var(--text,#e8f2fb);border-color:rgba(124,200,255,.55)}</style>'
$wbIndexHtml = $wbIndexHtml.Replace('</head>', $wbBackCss + '</head>')
$wbBackLink = '<a class="portal-back" href="' + $portalBackHrefAttr + '" title="返回守中致通运营总站">' + (Esc-Html $portalLabelWb) + '</a>'
$wbIndexHtml = $wbIndexHtml.Replace('<nav class="nav" id="nav">', $wbBackLink + "`r`n" + '<nav class="nav" id="nav">')
if ($installerSrc) {
  $wbInstallAttr = '../download/' + $installerName
  $wbIndexHtml = $wbIndexHtml.Replace('data-desktop-install=""', 'data-desktop-install="' + (Esc-Html $wbInstallAttr) + '" data-desktop-install-size="' + $desktopSize + '"')
}
Write-Utf8 $wbIndex $wbIndexHtml

$webCfg = [ordered]@{
  schema = 'workbench/v1'
  web = $true
  site = [ordered]@{ id = 'workbench'; name = '学业工作台'; parent = '../index.html'; standalone = $true }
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
    builtAt = $builtAt
    note = '静态网页版 · 一源多站工作台子站；不包含本地配置、桌面启动参数、账号或凭据。'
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
$cfgJs = "/* 守中致通 · 学业工作台 · 网页版配置（自动生成，勿手改）`r`n   源：config/workbench.json；仅保留网页所需字段`r`n   生成：$builtAt`r`n*/`r`nwindow.WORKBENCH =`r`n" + $cfgJson + ";`r`n"
Write-Utf8 (Join-Path $wbRoot 'config\workbench.js') $cfgJs

$healthZones = @()
$zoneSources = [ordered]@{
  knowledge = (Join-Path $wbRoot 'zones\knowledge\index.html')
  toolbox = (Join-Path $wbRoot 'zones\toolbox\index.html')
  build = (Join-Path $wbRoot 'zones\build\index.html')
}
foreach ($z in $webCfg.zones) {
  $src = $zoneSources[$z.id]
  if (-not $src -or -not (Test-Path -LiteralPath $src)) { throw "工作台子站缺少 $($z.id) 入口" }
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
  checkedAt = $builtAt
  appVersion = $version
  total = 3
  connected = 3
  web = $true
  note = '打包时校验，非运行时探测。'
  zones = $healthZones
}
$healthJson = $health | ConvertTo-Json -Depth 20
$healthJs = "/* 守中致通 · 网页版 · 打包时校验（自动生成，勿手改）`r`n   生成：$($health.checkedAt)`r`n*/`r`nwindow.WORKBENCH_HEALTH =`r`n" + $healthJson + ";`r`n"
Write-Utf8 (Join-Path $wbRoot 'runtime\health.js') $healthJs
$healthAlias = [ordered]@{
  ok = $true
  appVersion = $version
  checkedAt = $health.checkedAt
  health = 'runtime/health.js'
  note = '兼容别名：新体检点是 runtime/health.js；本 JSON 仅用于旧监控探测。'
} | ConvertTo-Json -Depth 5
Write-Utf8 (Join-Path $wbRoot 'runtime\health.json') $healthAlias

$wbReadme = @'
# 守中致通 · 学业工作台（工作台子站）

- 版本：__VERSION__
- 入口：`index.html`
- 返回总站：`../index.html`
- 结构：解行相应（学什么）· 巧传成范（怎么做）· 法依程式（怎么建）
- 本目录由同一套源与总站一起生成；可以整体随总站部署在 `/workbench/`，也可以把本目录全部文件单独上传到独立子域名。
- `manifest.webmanifest` + `sw.js` 提供 PWA 安装与离线壳；Service Worker 作用域仅限本目录（`/workbench/`），不会接管总站或实验室子站。
- 三位以副本形式放在 `zones/` 下；`zones/lab/` 为工作台内嵌实验台副本，独立实验室入口在 `../lab/`。
- 体检点：`runtime/health.js` 为准；`runtime/health.json` 为兼容别名。
- 旧根地址过渡页由总站目录生成并统一指向本目录；全局校验见总站根目录 `SHA256SUMS.txt`。
'@
Write-Utf8 (Join-Path $wbRoot 'README.md') $wbReadme.Replace('__VERSION__', $version)

# ── 3. 实验室子站 ──────────────────────────────────────────────
$labRoot = Join-Path $webRoot 'lab'
New-Item -ItemType Directory -Path $labRoot -Force | Out-Null
$labSourceRoot = Join-Path $app 'zones\lab'
Check-File (Join-Path $labSourceRoot '演示总台.html') '实验室演示总台' | Out-Null
Get-ChildItem -LiteralPath $labSourceRoot -Force | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination $labRoot -Recurse -Force
}
$labBackNav = '<a class="tab" href="' + $portalBackHrefAttr + '" title="返回守中致通运营总站">' + (Esc-Html $portalLabelLab) + '</a>'
foreach ($f in Get-ChildItem -LiteralPath $labRoot -Filter '*.html' -File) {
  $html = Read-Utf8 $f.FullName
  if ($html -notmatch '← 守中致通') {
    $html = $html.Replace('<nav class="tabs" aria-label="演示导航">', '<nav class="tabs" aria-label="演示导航">' + $labBackNav)
  }
  if ($f.Name -eq '演示总台.html') {
    $html = $html.Replace('<title>高中虚拟演示 · 总台</title>', '<title>守中致通 · 实验室 · 高中虚拟演示</title>')
    $html = $html.Replace('<div class="brand"><i></i><span>高中虚拟演示</span></div>', '<div class="brand"><i></i><span>守中致通 · 实验室</span></div>')
  }
  [System.IO.File]::WriteAllText($f.FullName, $html, (New-Object System.Text.UTF8Encoding($false)))
}
Copy-Item -LiteralPath (Join-Path $labRoot '演示总台.html') -Destination (Join-Path $labRoot 'index.html') -Force
Copy-Item -LiteralPath $versionPath -Destination (Join-Path $labRoot 'VERSION') -Force

# ── 4. 巧传成范工具子站 ────────────────────────────────────────
$toolsRoot = Join-Path $webRoot 'tools'
New-Item -ItemType Directory -Path $toolsRoot -Force | Out-Null
Get-ChildItem -LiteralPath $toolboxSite -Force | Where-Object { $_.Name -notmatch '\.bak' -and $_.Name -notmatch '~$' } | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination $toolsRoot -Recurse -Force
}
$toolsIndex = Join-Path $toolsRoot 'index.html'
if (Test-Path -LiteralPath $toolsIndex) {
  $th = Read-Utf8 $toolsIndex
  if ($th -notmatch '返回守中致通运营总站') {
    $toolsBack = '<a href="' + $portalBackHrefAttr + '" title="返回守中致通运营总站" style="display:inline-flex;align-items:center;gap:6px;padding:0 12px;height:36px;border:1px solid var(--line,rgba(126,176,214,.3));border-radius:8px;color:inherit;text-decoration:none;font-size:13px;white-space:nowrap">' + (Esc-Html $portalLabelTools) + '</a>'
    $th = $th.Replace('<div class="topbar-actions">', '<div class="topbar-actions">' + $toolsBack)
  }
  Write-Utf8 $toolsIndex $th
}
Copy-Item -LiteralPath $versionPath -Destination (Join-Path $toolsRoot 'VERSION') -Force

# 通用子站回退：后续在 contracts/sites.json 新增 kind=static 的子站并给出 source，即可自动复制出独立入口
foreach ($s in $sites) {
  if ($s.id -eq 'workbench') { continue }
  $destRoot = Join-Path $webRoot (([string]$s.path).TrimEnd('/') -replace '/', '\')
  $destIndex = Join-Path $destRoot 'index.html'
  if (-not (Test-Path -LiteralPath $destIndex)) {
    $srcRoot = Resolve-AppPath ([string]$s.source)
    Check-File $srcRoot "子站 $($s.id) 源目录" | Out-Null
    New-Item -ItemType Directory -Path $destRoot -Force | Out-Null
    Get-ChildItem -LiteralPath $srcRoot -Force | Where-Object { $_.Name -notmatch '\.bak' -and $_.Name -notmatch '~$' } | ForEach-Object {
      Copy-Item -LiteralPath $_.FullName -Destination $destRoot -Recurse -Force
    }
    if (-not (Test-Path -LiteralPath $destIndex)) {
      $entryName = Split-Path -Leaf ([string]$s.entry)
      $entrySrc = Join-Path $destRoot $entryName
      if (Test-Path -LiteralPath $entrySrc) { Copy-Item -LiteralPath $entrySrc -Destination $destIndex -Force }
      else { throw "子站 $($s.id) 源目录缺少入口 $entryName" }
    }
  }
  if (Test-Path -LiteralPath $destIndex) {
    $gh = Read-Utf8 $destIndex
    if ($gh -notmatch '返回守中致通运营总站' -and $gh -notmatch '← 守中致通' -and $gh -notmatch '← 总站') {
      $chip = '<a href="' + $portalBackHrefAttr + '" title="返回守中致通运营总站" style="position:fixed;left:12px;top:12px;z-index:9999;display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid rgba(126,176,214,.35);border-radius:8px;background:rgba(7,16,25,.85);color:#e8f2fb;text-decoration:none;font-size:12px">' + (Esc-Html $portalLabelTools) + '</a>'
      if ($gh -match '</body>') { $gh = ([regex]'</body>').Replace($gh, ($chip + '</body>'), 1) }
      else { $gh = $chip + $gh }
      Write-Utf8 $destIndex $gh
    }
  }
  if (-not (Test-Path -LiteralPath (Join-Path $destRoot 'VERSION'))) {
    Copy-Item -LiteralPath $versionPath -Destination (Join-Path $destRoot 'VERSION') -Force
  }
}

# ── 5. 子站元数据、脱敏、戳、总清单 ─────────────────────────────
foreach ($s in $sites) {
  $siteRoot = Join-Path $webRoot (([string]$s.path).TrimEnd('/') -replace '/', '\')
  $siteBackLabel = switch ([string]$s.id) {
    'workbench' { $portalLabelWb }
    'lab' { $portalLabelLab }
    'tools' { $portalLabelTools }
    default { $portalLabelTools }
  }
  $meta = [ordered]@{
    schema = 'workbench/site/v1'
    id = [string]$s.id
    name = [string]$s.name
    version = $version
    kind = [string]$s.kind
    entry = 'index.html'
    path = [string]$s.path
    standalone = $true
    parent = $portalBackHref
    portalBack = [ordered]@{ href = $portalBackHref; label = $siteBackLabel }
    source = [string]$s.source
    note = '由同一套源与 VERSION 构建；本目录可随总站部署，也可单独上传到独立子域名。'
  }
  Write-Utf8 (Join-Path $siteRoot 'site.json') (($meta | ConvertTo-Json -Depth 10) + "`r`n")
}

$sanitizer = Join-Path $PSScriptRoot 'sanitize_release.py'
& python $sanitizer $webRoot
if ($LASTEXITCODE -ne 0) { throw "发布包隐私门禁失败：$webRoot 仍含本机绝对路径" }
Update-AssetStamps $wbIndex $wbRoot

$siteEntries = @()
foreach ($s in $sites) {
  $siteRel = ([string]$s.path).TrimEnd('/') -replace '/', '\'
  $siteRoot = Join-Path $webRoot $siteRel
  $siteFiles = @(Get-ChildItem -LiteralPath $siteRoot -Recurse -File)
  $siteEntries += [ordered]@{
    id = [string]$s.id
    order = [int]$s.order
    name = [string]$s.name
    badge = [string]$s.badge
    tagline = [string]$s.tagline
    description = [string]$s.description
    path = [string]$s.path
    entry = [string]$s.entry
    kind = [string]$s.kind
    standalone = $true
    version = $version
    tags = @($s.tags)
    files = $siteFiles.Count
    bytes = [int64](($siteFiles | Measure-Object Length -Sum).Sum)
  }
}
$siteMap = [ordered]@{
  schema = 'workbench/sites-build/v1'
  version = $version
  displayVersion = $displayVersion
  portal = [ordered]@{ id = [string]$sitesCfg.portal.id; name = [string]$sitesCfg.portal.name; title = [string]$sitesCfg.portal.title; path = '.'; entry = 'index.html' }
  sites = $siteEntries
  builtAt = $builtAt
  checksums = [ordered]@{ file = 'SHA256SUMS.txt'; href = 'SHA256SUMS.txt'; algorithm = 'SHA256'; covers = '除 SHA256SUMS.txt 自身外的全部文件' }
  changelog = $changelog
  shimRetire = $shimRetire
  note = '一源多站发布清单；每个子站目录含 index.html、VERSION、site.json，可单独部署。'
}
Write-Utf8 (Join-Path $webRoot 'sites.json') (($siteMap | ConvertTo-Json -Depth 20) + "`r`n")

$publicReadme = @'
# 守中致通 · 一源多站上线包（__VERSION__）

本包由同一套源码与同一个版本源构建，根目录是运营总站，下面是可独立访问、也可单独部署的子站：

| 路径 | 站点 | 入口 | 说明 |
| --- | --- | --- | --- |
| `/` | 运营总站 | `index.html` | 导航门户、子站目录、版本与站点清单 |
| `/workbench/` | 学业工作台 | `workbench/index.html` | 解行相应 / 巧传成范 / 法依程式；PWA 与离线缓存作用域仅限本目录 |
| `/lab/` | 实验室 | `lab/index.html` | 物理、化学、生物、数学交互演示与实验目录；可直接只分享此链接 |
| `/tools/` | 巧传成范 | `tools/index.html` | 独立工具链入口；本地优先，数据留在浏览器 |

每个子站都有自己的 `VERSION`、`site.json`，完整清单见根目录 `sites.json`；总清单 `SHA256SUMS.txt` 覆盖除自身外的全部文件。

## 变更记录

__CHANGELOG_MD__

版本号可在总站页脚点开查看同一份变更记录；完整校验入口见总站页脚「校验文件」与 `sites.json.checksums`。

## 一源怎么落地

- 单一拓扑：`学业工作台/应用/contracts/sites.json` 登记总站与子站；新增子站先改这一处。
- 单次构建：在 `学业工作台/应用` 运行 `pwsh -NoProfile -File scripts/build-web.ps1 -WithHandoff`，同时生成总站、各子站、契约校验、隐私脱敏与发布卫生门禁。
- 单一版本：所有站点共享 `学业工作台/应用/VERSION`；子站目录各有同版本 `VERSION` 与 `site.json`，不会版本分叉。
- 可单站部署：`lab/` 目录本身就是完整实验室站点；把目录内全部文件上传到独立子域名根目录即可（不要多套一层 `lab`）。

## 部署到 TRAE / 静态托管

1. 解压上线包，把根目录内全部内容作为站点根目录上传；保留目录结构，不要只上传 `index.html`，不要多套一层 `网页版` 目录。
2. 上传后先访问 `/VERSION` 核对返回 `__VERSION__`，再依次检查 `/index.html`、`/workbench/index.html`、`/lab/`、`/tools/`。
3. `/workbench/` 的 PWA 安装与离线缓存依赖 HTTPS；现行 Service Worker 位于 `/workbench/sw.js`，作用域不会覆盖总站和实验室。根目录 `/sw.js` 是一次性注销垫片，用于清理旧根作用域 PWA 遗留。
4. 只把实验室给老师看时，发送 `/lab/` 链接即可；同一域名下其他子站仍然存在但不会被链接暴露。需要真正权限隔离时，把 `lab/` 目录单独部署到独立子域名或单独托管项目。
5. 独立部署实验室且需要返回总站时，在应用目录追加 `-PortalUrl https://总站地址/`（可选 `-PortalLabel "← 守中致通"`）重新构建，再上传 `lab/` 目录；默认不指定时返回链接为相对路径 `../index.html`。

## 兼容与边界

- 旧根地址（`知识库/`、`工具箱/`、`建设区/`、`子台/`、`legacy/`、`zones/` 等）保留过渡页，统一跳回 `/workbench/index.html` 对应视图；过渡页带 `<link rel="canonical">` 指向新入口，至少保留一学期；旧 `#knowledge` 等 hash 由总站脚本转交工作台。
- 根目录 `sw.js` 是旧根作用域 PWA 的一次性注销垫片：旧设备检查 `/sw.js` 更新后会注销旧 Service Worker、清理旧根缓存并保留 `/workbench/` 缓存。退场判据写入 `sites.json.shimRetire`：垫片部署满两周、旧根作用域流量连续 14 天为 0、且至少跨过两个完整发布版本；三项同时满足才可删除，缺少流量证据时继续保留。
- 总站页脚显示当前版本与构建时间（与 `sites.json` 的 `builtAt` 同一次构建）；版本号可点开查看 `sites.json.changelog`，旁边的「校验文件」直达 `SHA256SUMS.txt`。
- Windows 桌面版安装包放在 `download/` 目录；总站首页与工作台侧栏提供「安装软件」入口，与该目录同批上线。
- 纯静态包，不需要 Node、数据库、重写规则或构建命令。
- 包内不含账号、密码、域名、证书、托管配置或本机启动脚本；学情等浏览器本地数据只存访问者本机。
- 上线前复核：知识库教材原文与题库的版权/隐私边界；工具箱数据只应留在浏览器本地；域名、备案与证书由用户或托管平台掌握。朗读功能已于 2026-12-27 下掉（音源公开授权未取得），不再含朗读音频。

## 隐私

- 打包时已扫描并清除 Windows 本机绝对路径；包内 `[A-Z]:\` 计数为 0。
- 发布卫生门禁要求：0 隐私残留、0 临时文件、0 零字节文件、0 本地引用断链。
'@
$publicReadme = $publicReadme.Replace('__VERSION__', $version).Replace('__CHANGELOG_MD__', $changelogMd)
Write-Utf8 (Join-Path $webRoot 'README.md') $publicReadme

if (-not (Test-Path -LiteralPath $releaseRoot)) { New-Item -ItemType Directory -Path $releaseRoot -Force | Out-Null }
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
  if (-not $installerSrc) { throw '缺少 Windows 桌面安装包：网页版上线前必须有「安装软件」下载入口与安装包，先运行 scripts/build-desktop.ps1。' }
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $zipName = "守中致通-v$version-上线包-$(Get-Date -Format 'yyyyMMdd').zip"
  $zipPath = Join-Path $releaseRoot $zipName
  if (Test-Path -LiteralPath $zipPath) { Remove-Item -LiteralPath $zipPath -Force }
  [System.IO.Compression.ZipFile]::CreateFromDirectory($webRoot, $zipPath, [System.IO.Compression.CompressionLevel]::Optimal, $false)
  $zipHash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLower()
}

if ($WithHandoff) {
$handoffTpl = @'
# 守中致通 · 一源多站上线交接

- 版本：__VERSION__
- 打包时间：__BUILT__
- 上线包：__ZIP__
- 上线包 SHA256：__HASH__
- 线上地址：TRAE 托管（旧站参考 `https://centeredflow.traesite.cn/`，以本次 TRAE 部署返回地址为准）
- 可上传内容：上线包解压后的根目录（等价于 `网页版/` 内全部文件），入口 `index.html`
- 站点结构：总站 `/`、工作台 `/workbench/`、实验室 `/lab/`、巧传成范 `/tools/`
- 站点清单：根 `sites.json`、各子站 `site.json` / `VERSION`；总校验 `SHA256SUMS.txt`

## 本版改动（__VERSION__）

1. **五项原则落地强化**：下一步建议显示依据并支持「换一个」（按钮 / `Alt+Shift+N` / 命令面板）；法依程式新增五项原则单一源面板，页面、校验脚本与 `engineering-library.json` 同源。
2. **变更记录与校验入口**：`sites.json.changelog` 记录各版变更，总站页脚版本号可点开查看；版本旁「校验文件」直达 `SHA256SUMS.txt`，`sites.json.checksums` 与包内 README 同步。
3. **发布口径校准**：修正发布说明、工程现状、接手卡与版本状态中的过期记录，统一现行五项原则与 `check-all` 25 项口径；版本升至 `6.0.1-M5D178`。
4. **一源多站结构保持**：总站 `/`、工作台 `/workbench/`、实验室 `/lab/`、巧传成范 `/tools/`；各子站可单独部署，旧地址过渡页带 canonical。
5. **承接 Windows 桌面版 6.0.0**：桌面壳与线上静态页共用同一套单源页面；桌面版继续使用 `学业工作台/应用`，线上包仍为纯静态一源多站。
6. **发布门禁与垫片退场**：执行本机路径脱敏、发布卫生检查（0 隐私残留、0 临时文件、0 零字节文件、0 本地引用断链）与全包 SHA256；`workbench/sw.js` 仅作用于 `/workbench/`；根 `sw.js` 垫片按 `sites.json.shimRetire` 三项判据同时满足才删除。

## 给 TRAE / 静态托管

1. 解压上线包，把根目录内全部文件作为站点根目录上传（等价于上传 `网页版/` 目录内全部文件）。
2. 保留目录结构，不要只上传 `index.html`；不要多套一层 `网页版` 目录；总站 `index.html`、`sites.json`、`VERSION` 与 `SHA256SUMS.txt` 必须在站点根可访问。
3. 需要 HTTPS 与正确 MIME；`/workbench/` 的 Service Worker、安装到桌面与离线缓存依赖 HTTPS（localhost 除外）。
4. 纯静态包，不需要 Node、数据库、重写规则或构建命令；构建产物就是当前目录。
5. 上传后依次打开：`/VERSION` 应为 `__VERSION__`；`/index.html` 显示总站与三个子站卡片，页脚版本号可打开变更记录且「校验文件」可打开 `SHA256SUMS.txt`，首页「安装 Windows 桌面版」或顶栏「安装软件」可下载 `/download/守中致通-__SEMVER__-setup.exe`；`/workbench/index.html` 正常进入工作台且侧栏有「安装软件」入口；`/lab/` 正常进入实验室且顶部有「← 守中致通」；`/tools/` 正常进入工具子站；旧地址如 `/知识库/index.html` 跳回工作台对应视图。

## 单独分享 / 独立部署实验室

- 只把实验室给老师看：发送部署地址下的 `/lab/` 链接即可。
- 需要真正与其他站点隔离：把上线包里的 `lab/` 目录内全部文件上传到独立子域名（或单独 TRAE 项目）的站点根目录，不要多套一层 `lab/`；目录内相对路径可直接工作。
- 若独立实验室需要返回总站：在应用目录用 `pwsh -NoProfile -File scripts/build-web.ps1 -PortalUrl https://你的总站地址/ -PortalLabel "← 守中致通"` 重新生成网页版，再只上传 `lab/` 目录；不指定时默认返回相对路径 `../index.html`。
- 同一域名下的 `/workbench/`、`/tools/` 仍可被知道地址的人访问；如需权限隔离，请使用独立子域名、平台访问控制或私有部署。

## 上线前必须确认

1. 访问范围：建议先做私有访问或密码保护；知识库含教材原文、题目与来源元数据，公开访问前确认版权与隐私边界。
2. 音频来源：朗读功能已于 2026-12-27 下掉（`assets/audio/recite/` 与 42 条朗读授权条目均已删除；原 edge-tts 与 text_to_audio_plus 音源公开授权未取得）；剩余 `assets/audio/` 仅 BGM 29 首与界面/必背专属音效 22 条，来源、时长与哈希登记在 `assets/audio/LICENSE.json`，公开部署前仍按该文件复核。
3. 工具箱数据：密码面板等数据只应留在访问者浏览器，不应上传服务器；上线前确认没有默认密码、演示数据或调试数据。
4. 域名与备案：域名、DNS、备案、证书、托管账号由用户或 TRAE 平台持有和操作；本包不包含这些凭据。
5. 不要上传 `应用/`、`发布/`、原始产品目录或任何本地配置文件；只上传上线包解压后的根目录内容。

## 边界

- 本包是静态发布包，不含运行时服务端探测；health 是打包时校验快照。
- 真实题库按需加载：题库清单在 `data/quiz-index.js`，题目在 `data/quiz/` 分片，导引公式库在 `vendor/katex/`；自产题隔离在 `content/quarantine/quiz/`，不打包、不回流。
- 各子站共享同一版本号 `__VERSION__`；后续新增子站只改 `contracts/sites.json` 并重跑构建。

## 验收

- `/VERSION` 返回 `__VERSION__`；总站页脚显示版本 `__VERSION__` 与构建时间，且与 `sites.json` 的 `builtAt` 一致。
- 总站三个子站卡片均可进入；`workbench` 页脚显示 `v__DISPLAY__` 对应版本号；`lab` 与 `tools` 顶部有返回总站入口。
- 旧根 PWA：`/sw.js` 返回一次性注销垫片；已装旧根 PWA 的设备刷新后注销旧 SW、清理旧根缓存；`/workbench/sw.js` 独立注册并保留自身缓存。
- 旧地址如 `/legacy/解行相应.html` 含 `<link rel="canonical">` 指向 `../workbench/index.html#knowledge` 并跳转工作台；过渡页至少保留一学期。
- 工作台首次完整打开后断网刷新仍可进入，恢复联网后台更新；实验室与工具子站不注册根 Service Worker。
- 体检点：工作台 `runtime/health.js` 显示 3/3（打包时校验）；计数以 `status.json` 为准。
'@
$handoff = $handoffTpl.Replace('__VERSION__', $version).Replace('__SEMVER__', $semver).Replace('__DISPLAY__', $displayVersion.TrimStart('v')).Replace('__BUILT__', $builtAt).Replace('__ZIP__', $zipPath).Replace('__HASH__', $zipHash)
Write-Utf8 (Join-Path $releaseRoot '上线交接.md') $handoff
} elseif (-not $KeepExistingHandoff) {
  $handoffPath = Join-Path $releaseRoot '上线交接.md'
  if (Test-Path -LiteralPath $handoffPath) { Remove-Item -LiteralPath $handoffPath -Force }
}

$size = (Get-ChildItem -LiteralPath $webRoot -Recurse -File | Measure-Object -Property Length -Sum).Sum
Write-Host "OK  一源多站网页版已生成：$webRoot"
Write-Host "OK  总站=1 · 子站=$($sites.Count)（$((($sites | ForEach-Object { $_.id }) -join ' / '))） 文件数=$(@(Get-ChildItem -LiteralPath $webRoot -Recurse -File).Count)  大小=$([math]::Round($size / 1MB, 1)) MB  版本=$version"
if ($installerSrc) { Write-Host "OK  软件安装入口=已接入（download/$installerName，$desktopSize）" } else { Write-Host 'NOTE 软件安装入口暂未接入（缺少桌面安装包）' }
if ($WithHandoff) { Write-Host "OK  已生成上线包：$zipPath（SHA256=$zipHash）与上线交接.md" }
else { Write-Host "NOTE 本轮只生成网页版；未生成交接说明或上线包，等用户明确要求。" }
Write-Host "NOTE 交付时只上传「网页版」内容或上线包解压后的根目录；不要上传应用、发布或原始产品目录。"