# 学业工作台 · 启动器（2026-12-13 加固版）
# 规则：只留一个实例、只用一个端口、先清自己的旧服务再起新的。
param([switch]$Check)

$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$web = Join-Path $root '网页版'
$logDir = Join-Path $root '入口'
$log = Join-Path $logDir '启动日志.txt'
$toolbox = Join-Path $root '工具链\巧传成范'
$profile = Join-Path $logDir '.app-profile'
$port = 8772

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
function Test-App([string]$base, [int]$timeout = 6) {
    try {
        $r = Invoke-WebRequest ($base + '/index.html') -UseBasicParsing -TimeoutSec $timeout
        return ($r.StatusCode -eq 200 -and $r.Content -match '守中致通')
    } catch { return $false }
}
function Test-Port([int]$p) {
    $c = New-Object System.Net.Sockets.TcpClient
    try { $c.Connect('127.0.0.1', $p); $c.Close(); return $true } catch { return $false }
}
function Resolve-Python {
    foreach ($p in @('D:\Tools\Python312\python.exe', 'C:\Python312\python.exe')) { if (Test-Path $p) { return $p } }
    foreach ($n in @('python', 'py')) { $c = Get-Command $n -ErrorAction SilentlyContinue; if ($c) { return $c.Source } }
    return $null
}
function Resolve-Node {
    foreach ($p in @('D:\Tools\nodejs\node.exe')) { if (Test-Path $p) { return $p } }
    $c = Get-Command node -ErrorAction SilentlyContinue
    if ($c) { return $c.Source }
    return $null
}
function Test-Toolbox {
    try { $r = Invoke-WebRequest 'http://127.0.0.1:8090/' -UseBasicParsing -TimeoutSec 3; return ($r.StatusCode -eq 200) } catch { return $false }
}
function Stop-OurServers {
    $killed = 0
    Get-CimInstance Win32_Process -Filter "Name='python.exe'" -ErrorAction SilentlyContinue | ForEach-Object {
        if ($_.CommandLine -and $_.CommandLine -match 'http\.server\s+877\d') {
            try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop; $killed++ } catch { }
        }
    }
    return $killed
}

Say '—— 启动开始 ——'

if ($Check) {
    Say ('8772 页面可读：' + (Test-App 'http://127.0.0.1:8772' 8))
    Say ('8090 工具箱可读：' + (Test-Toolbox))
    Say ('python：' + (Resolve-Python))
    Say ('node：' + (Resolve-Node))
    exit 0
}

if (-not (Test-Path (Join-Path $web 'index.html'))) {
    Fail ('找不到 ' + (Join-Path $web 'index.html') + "`n先构建：应用\scripts\build-web.ps1")
}

# 单实例：同一时间只让一个启动器干活，连点多次不会叠出一堆服务
$mutex = New-Object System.Threading.Mutex($false, 'Global\ShouZhongZhiTongLauncher')
$owned = $false
try { $owned = $mutex.WaitOne(12000) } catch { $owned = $false }
if (-not $owned) {
    Say '另一个启动器正在起，等它就绪'
    for ($i = 0; $i -lt 20; $i++) {
        if (Test-App ('http://127.0.0.1:' + $port) 3) { break }
        Start-Sleep -Milliseconds 500
    }
    Start-Process ('http://127.0.0.1:' + $port + '/index.html')
    Say '已交给已运行的实例，浏览器已打开'
    exit 0
}

try {
    $py = Resolve-Python
    if (-not $py) { Fail '找不到 python（试过 D:\Tools\Python312\python.exe 与 PATH 里的 python / py）' }
    Say ('python：' + $py)

    if (Test-App ('http://127.0.0.1:' + $port) 8) {
        Say ('8772 已在跑本工作台，直接复用')
    } else {
        # 自己之前留下的静态服务先清掉，避免 8772-8776 越积越多
        $killed = Stop-OurServers
        if ($killed -gt 0) { Say ('清掉旧静态服务 ' + $killed + ' 个') }
        for ($i = 0; $i -lt 20 -and (Test-Port $port); $i++) { Start-Sleep -Milliseconds 250 }

        try {
            Start-Process -FilePath $py -ArgumentList @('-m', 'http.server', "$port", '--bind', '127.0.0.1') `
                -WorkingDirectory $web -WindowStyle Hidden | Out-Null
        } catch { Fail ('起静态服务失败：' + $_.Exception.Message) }

        $ready = $false
        for ($i = 0; $i -lt 40; $i++) {
            Start-Sleep -Milliseconds 500
            if (Test-App ('http://127.0.0.1:' + $port) 3) { $ready = $true; break }
        }
        if (-not $ready) {
            # 8772 真被别的程序占死才换端口
            foreach ($p in 8773..8780) {
                if (Test-Port $p) { continue }
                Start-Process -FilePath $py -ArgumentList @('-m', 'http.server', "$p", '--bind', '127.0.0.1') -WorkingDirectory $web -WindowStyle Hidden | Out-Null
                for ($i = 0; $i -lt 20; $i++) {
                    Start-Sleep -Milliseconds 400
                    if (Test-App ('http://127.0.0.1:' + $p) 3) { $port = $p; $ready = $true; break }
                }
                if ($ready) { break }
            }
        }
        if (-not $ready) { Fail ('静态服务起不来：8772-8780 都试过') }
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

    if (Get-AppWindow) {
        Say '应用窗口已在运行，直接打开同一地址'
        Start-Process $url
    } else {
        $opened = $false
        if ($edge) {
            try {
                $edgeArgs = @("--app=$url", "--user-data-dir=$profile", '--no-first-run', '--no-default-browser-check',
                    '--start-maximized', '--disable-session-crashed-bubble', '--disable-features=Translate')
                $p = Start-Process -FilePath $edge -ArgumentList $edgeArgs -PassThru
                Start-Sleep -Seconds 3
                if (-not $p.HasExited) { $opened = $true; Say ('应用窗口已打开：' + $url) }
                elseif (Get-AppWindow) { $opened = $true; Say '已有应用实例接管，新窗口已开' }
                else { Say ('Edge 退出（代码 ' + $p.ExitCode + '），改用默认浏览器') }
            } catch { Say ('Edge 启动异常：' + $_.Exception.Message) }
        }
        if (-not $opened) { Start-Process $url; Say ('已用默认浏览器打开：' + $url) }
    }
    Say '—— 启动结束 ——'
} finally {
    if ($owned) { try { $mutex.ReleaseMutex() } catch { } }
    $mutex.Dispose()
}
