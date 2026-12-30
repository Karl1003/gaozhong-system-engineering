

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$versionPath = Join-Path $root 'VERSION'
$jsonPath = Join-Path $root 'config\workbench.json'
$jsPath = Join-Path $root 'config\workbench.js'

if (-not (Test-Path -LiteralPath $versionPath)) { throw "缺少 VERSION：$versionPath" }
if (-not (Test-Path -LiteralPath $jsonPath)) { throw "缺少配置：$jsonPath" }

$version = (Get-Content -LiteralPath $versionPath -Raw -Encoding UTF8).Trim()
$cfg = Get-Content -LiteralPath $jsonPath -Raw -Encoding UTF8 | ConvertFrom-Json

if (-not $cfg.product) { throw '配置缺少 product' }
if ($cfg.product.version -ne $version) {
  throw "版本不一致：VERSION=$version，workbench.json=$($cfg.product.version)。先统一版本源。"
}
if (-not $cfg.zones -or $cfg.zones.Count -ne 3) { throw "配置必须正好 3 个区，当前=$($cfg.zones.Count)" }

$ids = @()
foreach ($z in $cfg.zones) {
  foreach ($field in @('id', 'name', 'role', 'entry')) {
    if (-not $z.$field) { throw "区 $($z.id) 缺少字段 $field" }
  }
  if ($ids -contains $z.id) { throw "区 id 重复：$($z.id)" }
  $ids += $z.id
}

& node (Join-Path $PSScriptRoot 'run-workflow.mjs') --validate | Out-Host
if ($LASTEXITCODE -ne 0) { throw '能力与工作流注册表校验失败' }
& node (Join-Path $PSScriptRoot 'build-recitation.mjs') | Out-Host
if ($LASTEXITCODE -ne 0) { throw '语文必背 60 篇运行时清单生成失败' }
& node (Join-Path $PSScriptRoot 'build-assistant-admission.mjs') | Out-Host
if ($LASTEXITCODE -ne 0) { throw '助手题准入映射生成失败' }
$packScript = [IO.Path]::GetFullPath((Join-Path $root '..\..\本地AGENTS\.skills\skill-packager\scripts\pack-skills.mjs'))
& node $packScript --validate | Out-Host
if ($LASTEXITCODE -ne 0) { throw '项目技能校验失败' }

$json = $cfg | ConvertTo-Json -Depth 30
$header = @"
/* 守中致通 · 学业工作台 · 自动生成，勿手改
   源：config/workbench.json + VERSION
   生成：scripts/build-config.ps1
*/
window.WORKBENCH =
"@
$content = $header + "`r`n" + $json + ";`r`n"
$utf8 = New-Object System.Text.UTF8Encoding($false)
[IO.File]::WriteAllText($jsPath, $content, $utf8)

if ($version -notmatch '-(M\d+D\d+)$') { throw "VERSION 缺少里程碑后缀（如 -M5D10）：$version" }
$milestone = $Matches[1]
$displayVersion = 'v' + ($version -replace '-.*$', '')

foreach ($name in @('index.html', '守中致通-手机版.html')) {
  $p = Join-Path $root $name
  if (-not (Test-Path -LiteralPath $p)) { continue }
  $html = [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8)
  if ($html -notmatch 'window\.APP_VERSION="[^"]*"') { throw "$name 缺少 window.APP_VERSION 标记" }
  if ($html -notmatch 'window\.APP_DISPLAY_VERSION="[^"]*"') { throw "$name 缺少 window.APP_DISPLAY_VERSION 标记" }
  $html = [regex]::Replace($html, 'window\.APP_VERSION="[^"]*"', 'window.APP_VERSION="' + $version + '"')
  $html = [regex]::Replace($html, 'window\.APP_DISPLAY_VERSION="[^"]*"', 'window.APP_DISPLAY_VERSION="' + $displayVersion + '"')
  $html = [regex]::Replace($html, '("id":"workbench"[^}]*?"version":")[^"]*(")', '${1}' + $version + '${2}')
  $html = [regex]::Replace($html, '("id":"workbench"[^}]*?"productionVersion":")[^"]*(")', '${1}' + $version + '${2}')
  $html = [regex]::Replace($html, '"status":"production-m\d+d\d+"', '"status":"production-' + $milestone.ToLower() + '"')
  $stamp = [System.Text.RegularExpressions.MatchEvaluator]{
    param($m)
    $rel = $m.Groups['path'].Value
    if ($rel -match '^(?:https?:)?//' -or $rel.StartsWith('data:')) { return $m.Value }
    $full = Join-Path $root ($rel -replace '/', '\')
    if (-not (Test-Path -LiteralPath $full)) { return $m.Value }
    $hash = (Get-FileHash -LiteralPath $full -Algorithm SHA256).Hash.Substring(0, 8).ToLowerInvariant()
    return $m.Groups['pre'].Value + $rel + '?v=' + $hash + $m.Groups['suf'].Value
  }
  $html = [regex]::Replace($html, '(?<pre>(?<![\w-])(?:href|src)=")(?<path>[^"?]+)\?v=[^"]+(?<suf>")', $stamp)
  [IO.File]::WriteAllText($p, $html, $utf8)
}

$manifestPath = Join-Path $root 'contracts\product-manifest.json'
if (Test-Path -LiteralPath $manifestPath) {
  $mf = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
  $wb = @($mf.products | Where-Object { $_.id -eq 'workbench' })
  if ($wb.Count -ne 1) { throw "product-manifest 的 workbench 产品数应为 1，当前=$($wb.Count)" }
  $wb[0].version = $version
  $wb[0] | Add-Member -NotePropertyName displayVersion -NotePropertyValue $displayVersion -Force
  $mf.updated = [string]$cfg.product.updated
  if (-not $mf.updated) { throw '配置缺少 product.updated，无法生成确定性 product-manifest' }
  $mf.status = 'production-' + $milestone.ToLower()
  $mfJson = $mf | ConvertTo-Json -Depth 30
  [IO.File]::WriteAllText($manifestPath, $mfJson + "`r`n", $utf8)
}

Write-Host "OK  workbench.js / 入口版本 / product-manifest 已同步  version=$version  display=$displayVersion  milestone=$milestone  zones=$($cfg.zones.Count)"
