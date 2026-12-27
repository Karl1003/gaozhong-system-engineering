param([switch]$SkipInstall, [switch]$SkipWebBuild)

$ErrorActionPreference = 'Stop'
$scriptsDir = $PSScriptRoot
$appDir = Split-Path $scriptsDir -Parent
$desktopDir = Join-Path $appDir 'desktop'
$productDir = Split-Path $appDir -Parent
$version = (Get-Content -LiteralPath (Join-Path $appDir 'VERSION') -Raw -Encoding UTF8).Trim()
$semver = ($version -split '-')[0]
$pkg = Get-Content -LiteralPath (Join-Path $desktopDir 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($pkg.version -ne $semver) {
  throw "desktop/package.json version=$($pkg.version) 与应用 VERSION 语义版本 $semver 不一致"
}

function Assert-WebSourceFresh([string]$webSource) {
  $webRoot = Split-Path -Parent $webSource
  $stampPath = Join-Path $webRoot 'SHA256SUMS.txt'
  if (-not (Test-Path -LiteralPath $stampPath)) {
    throw "网页版缺少构建校验戳：$stampPath（先运行 build-web.ps1 刷新网页版，不得用旧产物打包）"
  }
  $stampUtc = (Get-Item -LiteralPath $stampPath).LastWriteTimeUtc
  $newest = $null
  $newestRel = ''
  foreach ($rel in @('index.html', 'VERSION', 'manifest.webmanifest', 'sw.js', 'scripts\build-web.ps1', 'docs\三位合一体与逆熵系统观.md')) {
    $p = Join-Path $appDir $rel
    if (-not (Test-Path -LiteralPath $p)) { continue }
    $t = (Get-Item -LiteralPath $p).LastWriteTimeUtc
    if (-not $newest -or $t -gt $newest) { $newest = $t; $newestRel = $rel.Replace('\', '/') }
  }
  $dirSpecs = @(
    [pscustomobject]@{ Dir = 'config'; Exts = @('.js', '.css', '.json') }
    [pscustomobject]@{ Dir = 'styles'; Exts = @('.css', '.js') }
    [pscustomobject]@{ Dir = 'src'; Exts = @('.js') }
    [pscustomobject]@{ Dir = 'data'; Exts = $null }
    [pscustomobject]@{ Dir = 'assets'; Exts = $null }
    [pscustomobject]@{ Dir = 'zones'; Exts = $null }
    [pscustomobject]@{ Dir = 'vendor'; Exts = $null }
  )
  foreach ($spec in $dirSpecs) {
    $root = Join-Path $appDir $spec.Dir
    if (-not (Test-Path -LiteralPath $root)) { continue }
    foreach ($f in @(Get-ChildItem -LiteralPath $root -Recurse -File -Force)) {
      if ($spec.Exts -and $f.Extension -notin $spec.Exts) { continue }
      if ($f.FullName -match '\\node_modules\\' -or $f.Name -match '\.(bak|tmp|log)$') { continue }
      if (-not $newest -or $f.LastWriteTimeUtc -gt $newest) {
        $newest = $f.LastWriteTimeUtc
        $newestRel = $f.FullName.Substring($appDir.Length).TrimStart('\').Replace('\', '/')
      }
    }
  }
  if ($newest -and $newest -gt $stampUtc.AddSeconds(1)) {
    throw "网页版产物过期：源 $newestRel（$($newest.ToString('o'))）新于构建戳 $($stampUtc.ToString('o'))；请先运行 scripts/build-web.ps1 刷新网页版，不得用 -SkipWebBuild 把旧 build/web-runtime 打进安装包"
  }
  $webVersionPath = Join-Path $webSource 'VERSION'
  if (-not (Test-Path -LiteralPath $webVersionPath)) { throw "网页版缺少 VERSION：$webVersionPath" }
  $webVersion = ([System.IO.File]::ReadAllText($webVersionPath, [System.Text.Encoding]::UTF8)).Trim()
  if ($webVersion -ne $version) { throw "网页版版本 $webVersion 与应用 VERSION $version 不一致" }
  return [pscustomobject]@{
    StampUtc = $stampUtc
    NewestSourceUtc = $newest
    NewestSource = $newestRel
    WebVersion = $webVersion
  }
}

if (-not $SkipWebBuild) {
  & pwsh -NoProfile -File (Join-Path $scriptsDir 'build-web.ps1') -KeepExistingHandoff
  if ($LASTEXITCODE -ne 0) { throw "生成网页版失败：build-web.ps1 EXIT=$LASTEXITCODE" }
}
$webSource = Join-Path $productDir '网页版\workbench'
if (-not (Test-Path -LiteralPath (Join-Path $webSource 'index.html'))) {
  throw "缺少网页版工作台内容：$webSource（先运行 scripts\\build-web.ps1 或去掉 -SkipWebBuild）"
}
$freshness = Assert-WebSourceFresh -webSource $webSource
$buildDir = Join-Path $desktopDir 'build'
New-Item -ItemType Directory -Force -Path $buildDir | Out-Null
$webStage = Join-Path $buildDir 'web-runtime'
if (Test-Path -LiteralPath $webStage) { Remove-Item -LiteralPath $webStage -Recurse -Force }
Copy-Item -LiteralPath $webSource -Destination $webStage -Recurse -Force
$stageIndex = Join-Path $webStage 'index.html'
$stageHtml = [System.IO.File]::ReadAllText($stageIndex, [System.Text.Encoding]::UTF8)
$stageHtml = [regex]::Replace($stageHtml, '<style>\s*\.portal-back\{.*?</style>', '', [System.Text.RegularExpressions.RegexOptions]::Singleline)
$stageHtml = [regex]::Replace($stageHtml, '<a class="portal-back"[^>]*>.*?</a>\r?\n?', '', [System.Text.RegularExpressions.RegexOptions]::Singleline)
$stageHtml = [regex]::Replace($stageHtml, 'data-desktop-install="[^"]*"', 'data-desktop-install=""')
$stageHtml = [regex]::Replace($stageHtml, 'data-desktop-install-size="[^"]*"', 'data-desktop-install-size=""')
[System.IO.File]::WriteAllText($stageIndex, $stageHtml, (New-Object System.Text.UTF8Encoding($false)))
if ($stageHtml -match 'portal-back') { throw '桌面内嵌页面仍残留总站返回入口（portal-back）' }
foreach ($rel in @('index.html', 'VERSION', 'src\app.js', 'src\data.js')) {
  if (-not (Test-Path -LiteralPath (Join-Path $webStage $rel))) { throw "桌面内嵌页面缺少 $rel" }
}
$sourceFiles = @(Get-ChildItem -LiteralPath $webSource -Recurse -File -Force)
$stageFiles = @(Get-ChildItem -LiteralPath $webStage -Recurse -File -Force)
if ($stageFiles.Count -ne $sourceFiles.Count) {
  throw "build/web-runtime 暂存文件数与网页版源不一致：暂存 $($stageFiles.Count)，源 $($sourceFiles.Count)"
}
foreach ($sf in $sourceFiles) {
  $rel = $sf.FullName.Substring($webSource.Length).TrimStart('\')
  $dst = Join-Path $webStage $rel
  if (-not (Test-Path -LiteralPath $dst)) { throw "build/web-runtime 暂存缺少：$rel" }
  if ($rel -eq 'index.html') { continue }
  $srcHash = (Get-FileHash -LiteralPath $sf.FullName -Algorithm SHA256).Hash
  $dstHash = (Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash
  if ($srcHash -ne $dstHash) { throw "build/web-runtime 暂存与网页版源不一致：$rel（疑似旧暂存混入）" }
}
$stageIconDir = Join-Path $webStage 'assets'
New-Item -ItemType Directory -Force -Path $stageIconDir | Out-Null
$iconSrc = Join-Path $appDir 'assets\app-icon.ico'
if (-not (Test-Path -LiteralPath $iconSrc)) { throw "缺少桌面托盘图标源：$iconSrc" }
Copy-Item -LiteralPath $iconSrc -Destination (Join-Path $stageIconDir 'app-icon.ico') -Force
$stageFiles = @(Get-ChildItem -LiteralPath $webStage -Recurse -File -Force)
$freshnessPath = Join-Path $buildDir 'web-runtime-freshness.json'
$freshnessRecord = [ordered]@{
  schema = 'desktop-web-runtime-freshness/v1'
  stagedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
  sourceStampUtc = $freshness.StampUtc.ToString('o')
  newestSourceUtc = $freshness.NewestSourceUtc.ToString('o')
  newestSource = $freshness.NewestSource
  sourceVersion = $freshness.WebVersion
  files = $stageFiles.Count
  stageIndexSha256 = (Get-FileHash -LiteralPath $stageIndex -Algorithm SHA256).Hash.ToLower()
}
[System.IO.File]::WriteAllText($freshnessPath, (($freshnessRecord | ConvertTo-Json -Depth 4) + "`n"), (New-Object System.Text.UTF8Encoding($false)))
Copy-Item -LiteralPath (Join-Path $appDir 'assets\app-icon.ico') -Destination (Join-Path $buildDir 'icon.ico') -Force
if (-not (Test-Path -LiteralPath (Join-Path $desktopDir 'node_modules\electron\dist\electron.exe'))) {
  if ($SkipInstall) { throw '缺少 Electron 依赖，先去掉 -SkipInstall 或执行 npm install' }
  $env:ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'
  $env:ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
  Push-Location $desktopDir
  try {
    & npm install --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'npm install 失败' }
    if (-not (Test-Path -LiteralPath (Join-Path $desktopDir 'node_modules\electron\dist\electron.exe'))) {
      & node (Join-Path $desktopDir 'node_modules\electron\install.js')
      if ($LASTEXITCODE -ne 0) { throw 'Electron 二进制下载失败' }
    }
  } finally { Pop-Location }
}

$toolCache = Join-Path $env:LOCALAPPDATA 'electron-builder\Cache'
$tools = @(
  @('7zip@1.0.0', '7zip-win-x64.tar.gz'),
  @('winCodeSign-2.6.0', 'winCodeSign-2.6.0.7z'),
  @('nsis-3.0.4.1', 'nsis-3.0.4.1.7z'),
  @('nsis-resources-3.4.1', 'nsis-resources-3.4.1.7z')
)
foreach ($tool in $tools) {
  $dir = Join-Path $toolCache $tool[0]
  $file = Join-Path $dir $tool[1]
  if (-not (Test-Path -LiteralPath $file)) {
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    $url = "https://npmmirror.com/mirrors/electron-builder-binaries/$($tool[0])/$($tool[1])"
    & curl.exe -L -sS --retry 3 --max-time 240 -o $file $url
    if ($LASTEXITCODE -ne 0) { throw "构建工具下载失败：$($tool[1])" }
  }
}

$freshCheck = Assert-WebSourceFresh -webSource $webSource
if (-not (Test-Path -LiteralPath $freshnessPath)) { throw '缺少 build/web-runtime 新鲜度标记，拒绝打包（刷新保护）' }
$freshRecord = Get-Content -LiteralPath $freshnessPath -Raw -Encoding UTF8 | ConvertFrom-Json -DateKind String
if ($freshRecord.schema -ne 'desktop-web-runtime-freshness/v1' -or $freshRecord.sourceStampUtc -ne $freshCheck.StampUtc.ToString('o') -or $freshRecord.sourceVersion -ne $version) {
  throw 'build/web-runtime 新鲜度标记与当前网页版源不一致，拒绝打包（先重新运行 build-desktop.ps1 刷新暂存）'
}
$stageNow = @(Get-ChildItem -LiteralPath $webStage -Recurse -File -Force)
if ($stageNow.Count -ne [int]$freshRecord.files) {
  throw "build/web-runtime 文件数在暂存后发生变化（标记 $($freshRecord.files) / 当前 $($stageNow.Count)），拒绝打包"
}
$stageIndexNow = (Get-FileHash -LiteralPath $stageIndex -Algorithm SHA256).Hash.ToLower()
if ($stageIndexNow -ne $freshRecord.stageIndexSha256) {
  throw 'build/web-runtime/index.html 在暂存后被改动，拒绝打包'
}

$distDir = Join-Path $env:TEMP 'shouzhong-desktop-dist'
if (Test-Path -LiteralPath $distDir) { Remove-Item -LiteralPath $distDir -Recurse -Force }
$env:ELECTRON_BUILDER_BINARIES_MIRROR = 'https://npmmirror.com/mirrors/electron-builder-binaries/'
Push-Location $desktopDir
try {
  & npx electron-builder --win nsis --publish never "--config.directories.output=$distDir"
  if ($LASTEXITCODE -ne 0) { throw "electron-builder 失败：$LASTEXITCODE" }
} finally { Pop-Location }

$unpackedWeb = Join-Path $distDir 'win-unpacked\resources\web'
foreach ($rel in @('index.html', 'VERSION', 'src\app.js', 'src\data.js')) {
  if (-not (Test-Path -LiteralPath (Join-Path $unpackedWeb $rel))) { throw "打包产物缺少内置页面：resources\\web\\$rel" }
}
foreach ($assetDir in @('assets\audio', 'assets\symbols', 'assets\figures')) {
  $srcCount = @(Get-ChildItem -LiteralPath (Join-Path $appDir $assetDir) -Recurse -File -ErrorAction SilentlyContinue).Count
  $dstCount = @(Get-ChildItem -LiteralPath (Join-Path $unpackedWeb $assetDir) -Recurse -File -ErrorAction SilentlyContinue).Count
  if ($srcCount -ne $dstCount) { throw "打包产物资源不完整：$assetDir 源 $srcCount 个，包内 $dstCount 个" }
}
$installer = Get-ChildItem -LiteralPath $distDir -Filter '*-setup.exe' | Select-Object -First 1
if (-not $installer) { throw '没有找到生成的安装包' }
$canonicalDir = Join-Path $productDir '发布\桌面安装包'
if (-not (Test-Path -LiteralPath $canonicalDir)) { New-Item -ItemType Directory -Path $canonicalDir -Force | Out-Null }
$canonicalInstaller = Join-Path $canonicalDir "守中致通-$semver-setup.exe"
Copy-Item -LiteralPath $installer.FullName -Destination $canonicalInstaller -Force
if (-not $SkipWebBuild) {
  & pwsh -NoProfile -File (Join-Path $scriptsDir 'build-web.ps1') -KeepExistingHandoff
  if ($LASTEXITCODE -ne 0) { throw "刷新网页版安装软件入口失败：build-web.ps1 EXIT=$LASTEXITCODE" }
}
$sizeMb = [math]::Round($installer.Length / 1MB, 1)
Write-Output "OK 桌面版安装包：$($installer.FullName)（$sizeMb MB，版本 $version）"
Write-Output "OK 安装包已归档并可随网页版下载：$canonicalInstaller"
Write-Output 'NOTE 安装位置与数据目录均按用户偏好放 D 盘；安装包已内置网页版工作台内容（resources/web）；本脚本不自动安装、不出上线包、不部署。'