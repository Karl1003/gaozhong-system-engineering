# 从生产入口生成同目录手机版单文件；相对路径与生产入口一致。
# 用法：pwsh -File .\scripts\build-mobile.ps1
$ErrorActionPreference = 'Stop'
$app = Split-Path -Parent $PSScriptRoot
$source = Join-Path $app 'index.html'
$out = Join-Path $app '守中致通-手机版.html'
$versionFile = Join-Path $app 'VERSION'
if (-not (Test-Path -LiteralPath $source)) { throw "缺少生产入口：$source" }
$version = if (Test-Path -LiteralPath $versionFile) { (Get-Content -LiteralPath $versionFile -Raw).Trim() } else { 'M5D17' }
$html = Get-Content -LiteralPath $source -Raw -Encoding UTF8
if ($html -notmatch '<body data-theme="[^"]+"[^>]*>') { throw '生产入口缺少 body 标记' }
$html = $html -replace '<body data-theme="[^"]+"[^>]*>', '<body data-theme="light" data-wb-base="coldlight" class="mobile-edition" data-mobile-edition="1">'
$html = $html -replace 'Centered Flow · [^<]+', "Centered Flow · $version · 手机"
$html = $html.Replace('</head>', '<meta name="apple-mobile-web-app-title" content="守中致通"><link rel="manifest" href="./守中致通.webmanifest"></head>')
[IO.File]::WriteAllText($out, $html, (New-Object System.Text.UTF8Encoding($false)))
Write-Output "built mobile: $out ($((Get-Item -LiteralPath $out).Length) bytes, $version)"
