param([switch]$Check, [switch]$NoOpen)

$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $root '应用'
$toolbox = Join-Path $root '工具链\巧传成范'
$runtime = Join-Path $root 'runtime'
$log = Join-Path $runtime 'launch.log'
$appPort = 8772

if (-not (Test-Path -LiteralPath $runtime)) { New-Item -ItemType Directory -Path $runtime -Force | Out-Null }
if ((Test-Path -LiteralPath $log) -and ((Get-Item -LiteralPath $log).Length -gt 200KB)) { Move-Item -LiteralPath $log -Destination "$log.old" -Force }

function Say([string]$message) {
  $line = ('[{0}] {1}' -f (Get-Date -Format 'MM-dd HH:mm:ss'), $message)
  Add-Content -LiteralPath $log -Value $line -Encoding UTF8
  if ($Check) { Write-Host $line }
}
function Fail([string]$message) {
  Say ('失败：' + $message)
  try {
    Add-Type -AssemblyName System.Windows.Forms -ErrorAction Stop
    [System.Windows.Forms.MessageBox]::Show($message + "`n`n详情见：" + $log, '学业工作台 · 启动失败', 'OK', 'Warning') | Out-Null
  } catch {}
  exit 1
}
function Test-Port([int]$port) {
  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $ar = $client.BeginConnect('127.0.0.1', $port, $null, $null)
    if (-not $ar.AsyncWaitHandle.WaitOne(150)) { return $false }
    $client.EndConnect($ar)
    return $true
  } catch { return $false } finally { $client.Close() }
}
function Get-Text([string]$url, [int]$timeout = 3) {
  try {
    $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec $timeout
    $body = $response.Content
    if ($body -is [byte[]]) { $body = [System.Text.Encoding]::UTF8.GetString($body) }
    return [string]$body
  } catch { return '' }
}
function Get-AppVersion { try { return (Get-Content -LiteralPath (Join-Path $app 'VERSION') -Raw -ErrorAction Stop).Trim() } catch { return '' } }
function Test-App([int]$port) {
  $want = Get-AppVersion
  if (-not $want) { return $false }
  $got = (Get-Text "http://127.0.0.1:$port/VERSION" 2).Trim()
  return ($got -eq $want)
}
function Test-Toolbox {
  try {
    $response = Invoke-WebRequest -Uri 'http://127.0.0.1:8090/' -UseBasicParsing -TimeoutSec 3
    return ($response.StatusCode -eq 200)
  } catch { return $false }
}
function Resolve-Exe([string[]]$names) {
  foreach ($name in $names) {
    $cmd = Get-Command $name -ErrorAction SilentlyContinue
    if ($cmd -and $cmd.Source) { return $cmd.Source }
  }
  return $null
}
function Resolve-PythonW {
  foreach ($path in @('D:\Tools\Python312\python.exe', 'C:\Python312\python.exe', 'D:\Python312\python.exe')) {
    if (Test-Path -LiteralPath $path) { return $path }
  }
  return Resolve-Exe @('python')
}
function Resolve-Node {
  if (Test-Path -LiteralPath 'D:\Tools\nodejs\node.exe') { return 'D:\Tools\nodejs\node.exe' }
  return Resolve-Exe @('node')
}
function Stop-OurStaticServers {
  $count = 0
  Get-CimInstance Win32_Process -Filter "Name='python.exe' OR Name='pythonw.exe'" -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.CommandLine -and $_.CommandLine -match 'http\.server\s+(877\d)') {
      try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop; $count++ } catch {}
    }
  }
  return $count
}
function Start-AppServer([int]$port, [string]$python) {
  Say "正在启动静态服务：$port"
  $proc = Start-Process -FilePath $python -ArgumentList @('-m', 'http.server', "$port", '--bind', '127.0.0.1') -WorkingDirectory $app -WindowStyle Hidden -PassThru
  Say ("静态服务进程：" + $proc.Id)
  for ($i = 0; $i -lt 40; $i++) {
    if (Test-App $port) { return $true }
    Start-Sleep -Milliseconds 180
  }
  return $false
}
function Ensure-AppServer([string]$python) {
  if (Test-App $appPort) { Say "静态服务已就绪：$appPort"; return $appPort }
  if (Test-Port $appPort) {
    if (Test-App $appPort) { return $appPort }
    Say '端口被其他程序占用，改用备用端口'
  }
  foreach ($port in @($appPort) + (8773..8780)) {
    if (Test-Port $port) { continue }
    if (Start-AppServer $port $python) {
      Say "静态服务已启动：$port"
      return $port
    }
    Say "静态服务未能在端口 $port 就绪"
  }
  Fail '静态服务启动失败：8772-8780 均不可用'
}
function Ensure-Toolbox {
  if (Test-Toolbox) { Say '工具箱服务已就绪：8090'; return $true }
  $node = Resolve-Node
  if (-not $node) { Say '未找到 node，跳过工具箱服务'; return $false }
  if (Test-Port 8090) { Say '8090 被其他程序占用'; return $false }
  Start-Process -FilePath $node -ArgumentList @('server\server.js') -WorkingDirectory $toolbox -WindowStyle Hidden -PassThru | Out-Null
  for ($i = 0; $i -lt 40; $i++) {
    if (Test-Toolbox) { Say '工具箱服务已启动：8090'; return $true }
    Start-Sleep -Milliseconds 180
  }
  Say '工具箱服务未在 8090 就绪'
  return $false
}
function Build-AppUrl([int]$port) {
  $version = Get-AppVersion
  $base = "http://127.0.0.1:$port/?app=1"
  if ($version) { return "http://127.0.0.1:$port/?v=$([uri]::EscapeDataString($version))&app=1" }
  return $base
}

if ($Check) {
  Say ('版本：' + (Get-AppVersion))
  Say ('8772 页面可读：' + (Test-App 8772))
  Say ('8090 工具箱可读：' + (Test-Toolbox))
  Say ('pythonw：' + (Resolve-PythonW))
  Say ('node：' + (Resolve-Node))
  exit 0
}

if (-not (Test-Path -LiteralPath (Join-Path $app 'index.html'))) { Fail ('找不到 ' + (Join-Path $app 'index.html')) }

$mutex = New-Object System.Threading.Mutex($false, 'Global\ShouZhongZhiTongLauncher')
$owned = $false
try { $owned = $mutex.WaitOne(12000) } catch { $owned = $false }
if (-not $owned) {
  for ($i = 0; $i -lt 40; $i++) {
    if (Test-App $appPort) { break }
    Start-Sleep -Milliseconds 250
  }
  if (-not $NoOpen) {
    $port = $appPort
    foreach ($p in @($appPort) + (8773..8780)) { if (Test-App $p) { $port = $p; break } }
    $url = Build-AppUrl $port
    Start-Process $url
    Say ('已用默认浏览器打开：' + $url)
  }
  $mutex.Dispose()
  exit 0
}

try {
  $python = Resolve-PythonW
  if (-not $python) { Fail '找不到 pythonw / python' }
  $port = Ensure-AppServer $python
  Ensure-Toolbox | Out-Null
  if (-not $NoOpen) {
    $url = Build-AppUrl $port
    Start-Process $url
    Say ('已用默认浏览器打开：' + $url)
  }
  Say '启动结束'
} finally {
  if ($owned) { try { $mutex.ReleaseMutex() } catch {} }
  $mutex.Dispose()
}