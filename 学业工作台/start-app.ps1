# 学业工作台 · 启动器（2026-12-12 加固版）
# 做四件事：查网页版在不在 → 起静态服务（8772 被占就换 8773-8780）→ 等页面真能读 → 用 Edge 应用窗口打开，失败退回默认浏览器。
# 任何一步失败都写日志并弹窗，不再静默退出。
param([switch]$Check)

$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$web = Join-Path $root '网页版'
$logDir = Join-Path $root '入口'
$log = Join-Path $logDir '启动日志.txt'
$toolbox = Join-Path $root '工具链\巧传成范'
$profile = Join-Path $logDir '.app-profile'

if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Path $logDir -Force | Out-Null }
if ((Test-Path $log) -and ((Get-Item $log).Length -gt 200KB)) { Move-Item $log "$log.old" -Force }

function Say([string]$m) {
    $line = ('[{0}] {1}' -f (Get-Date -Format 'MM-dd HH:mm:ss'), $m)
    Write-Host $line
    Add-Content -LiteralPath $log -Value $line -Encoding utf8
}

function Fail([string]$m) {
    Say ('失败：' + $m)
    try {
        Add-Type -AssemblyName System.Windows.Forms -ErrorAction Stop
        [System.Windows.Forms.MessageBox]::Show($m + "`n`n详情见：" + $log, '学业工作台 · 启动失败', 'OK', 'Warning') | Out-Null
    } catch { }
    exit 1
}

function Test-App([string]$base) {
    try {
        $r = Invoke-WebRequest ($base + '/index.html') -UseBasicParsing -TimeoutSec 3
        return ($r.StatusCode -eq 200 -and $r.Content -match '守中致通')
    } catch { return $false }
}

function Test-Port([int]$p) {
    $c = New-Object System.Net.Sockets.TcpClient
    try { $c.Connect('127.0.0.1', $p); $c.Close(); return $true } catch { return $false }
}

function Resolve-Python {
    foreach ($p in @('D:\Tools\Python312\python.exe', 'C:\Python312\python.exe')) {
        if (Test-Path $p) { return $p }
    }
    foreach ($n in @('python', 'py')) {
        $c = Get-Command $n -ErrorAction SilentlyContinue
        if ($c) { return $c.Source }
    }
    return $null
}

function Resolve-Node {
    foreach ($p in @('D:\Tools\nodejs\node.exe')) { if (Test-Path $p) { return $p } }
    $c = Get-Command node -ErrorAction SilentlyContinue
    if ($c) { return $c.Source }
    return $null
}

function Test-Toolbox {
    try {
        $r = Invoke-WebRequest 'http://127.0.0.1:8090/' -UseBasicParsing -TimeoutSec 2
        return ($r.StatusCode -eq 200)
    } catch { return $false }
}

Say '—— 启动开始 ——'

if ($Check) {
    $ok = Test-App 'http://127.0.0.1:8772'
    Say ('8772 页面可读：' + $ok)
    Say ('8090 工具箱可读：' + (Test-Toolbox))
    Say ('python：' + (Resolve-Python))
    Say ('node：' + (Resolve-Node))
    exit 0
}

if (-not (Test-Path (Join-Path $web 'index.html'))) {
    Fail ('找不到 ' + (Join-Path $web 'index.html') + "`n先构建：应用\scripts\build-web.ps1")
}

$py = Resolve-Python
if (-not $py) { Fail '找不到 python（试过 D:\Tools\Python312\python.exe 与 PATH 里的 python / py）' }
Say ('python：' + $py)

$port = 0
if (Test-App 'http://127.0.0.1:8772') {
    $port = 8772
    Say '8772 已在跑本工作台，直接复用'
} else {
    $candidates = 8772..8780
    foreach ($p in $candidates) {
        if (-not (Test-Port $p)) { $port = $p; break }
    }
    if ($port -eq 0) { Fail '8772-8780 都被占用，起不了静态服务' }
    if ($port -ne 8772) { Say ('8772 被别的程序占用，改用 ' + $port) }
    try {
        Start-Process -FilePath $py -ArgumentList @('-m', 'http.server', "$port", '--bind', '127.0.0.1') `
            -WorkingDirectory $web -WindowStyle Hidden | Out-Null
    } catch {
        Fail ('起静态服务失败：' + $_.Exception.Message)
    }
    $ready = $false
    for ($i = 0; $i -lt 40; $i++) {
        Start-Sleep -Milliseconds 400
        if (Test-App "http://127.0.0.1:$port") { $ready = $true; break }
    }
    if (-not $ready) { Fail ('静态服务起来了但页面读不到（端口 ' + $port + '）') }
    Say ('静态服务就绪：' + $port)
}

$url = "http://127.0.0.1:$port/index.html"

$node = Resolve-Node
if ($node -and -not (Test-Toolbox)) {
    try {
        Start-Process -FilePath $node -ArgumentList @('server\server.js') -WorkingDirectory $toolbox -WindowStyle Hidden | Out-Null
        Say '工具箱服务已拉起（8090）'
    } catch { Say ('工具箱服务未起：' + $_.Exception.Message) }
}

$edge = @(
    (Join-Path ${env:ProgramFiles} 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe')
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

function Get-AppWindow() {
    $pat = '--user-data-dir=' + [regex]::Escape($profile)
    return @(Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -and $_.CommandLine -match $pat })
}

$opened = $false
if ($edge) {
    try {
        $edgeArgs = @(
            "--app=$url",
            "--user-data-dir=$profile",
            '--no-first-run',
            '--no-default-browser-check',
            '--start-maximized',
            '--disable-session-crashed-bubble',
            '--disable-features=Translate'
        )
        $p = Start-Process -FilePath $edge -ArgumentList $edgeArgs -PassThru
        Start-Sleep -Seconds 3
        if (-not $p.HasExited) {
            $opened = $true
            Say ('应用窗口已打开：' + $url)
        } elseif (Get-AppWindow) {
            $opened = $true
            Say '已有应用实例接管，新窗口已开'
        } else {
            Say ('Edge 退出且没有窗口（代码 ' + $p.ExitCode + '），改用默认浏览器')
        }
    } catch { Say ('Edge 启动异常：' + $_.Exception.Message) }
}
if (-not $opened) {
    Start-Process $url
    Say ('已用默认浏览器打开：' + $url)
}
Say '—— 启动结束 ——'
