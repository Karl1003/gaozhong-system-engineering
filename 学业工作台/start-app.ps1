# 学业工作台 · 启动器（2026-12-13 加固版）
# 规则：只留一个实例、只用一个端口、先清自己的旧服务再起新的。
param([switch]$Check)

$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $root '应用'
$logDir = Join-Path $root 'runtime'
$log = Join-Path $logDir 'launch.log'
$toolbox = Join-Path $root '工具链\巧传成范'
$profile = Join-Path $root '入口\.app-profile'
$port = 8772

if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Path $logDir -Force | Out-Null }
if (-not (Test-Path $profile)) { New-Item -ItemType Directory -Path $profile -Force | Out-Null }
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
        $r = Invoke-WebRequest ($base + '/.serve-root') -UseBasicParsing -TimeoutSec $timeout
        $body = $r.Content
        if ($body -is [byte[]]) { $body = [System.Text.Encoding]::UTF8.GetString($body) }
        return ($r.StatusCode -eq 200 -and ([string]$body) -match 'app')
    } catch { return $false }
}
function Test-Port([int]$p) {
    # 连未监听的端口在本机会卡 2 秒，必须自己限时
    $c = New-Object System.Net.Sockets.TcpClient
    try {
        $ar = $c.BeginConnect('127.0.0.1', $p, $null, $null)
        if (-not $ar.AsyncWaitHandle.WaitOne(120)) { return $false }
        $c.EndConnect($ar)
        return $true
    } catch { return $false } finally { $c.Close() }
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
function Get-ProfileEdges([string]$prof) {
    try {
        return @(Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($prof) })
    } catch { return @() }
}
function Get-ProfileWindow([string]$prof) {
    foreach ($p in (Get-ProfileEdges $prof)) {
        if ($p.CommandLine -match '--type=' -or $p.CommandLine -notmatch '--app=') { continue }
        try {
            $proc = Get-Process -Id $p.ProcessId -ErrorAction SilentlyContinue
            if ($proc -and $proc.MainWindowHandle -ne 0) { return $proc }
        } catch { }
    }
    return $null
}
function Get-ProfileAppUrl([string]$prof) {
    foreach ($p in (Get-ProfileEdges $prof)) {
        if ($p.CommandLine -match '--type=') { continue }
        if ($p.CommandLine -match '--app=([^ ]+)') { return $Matches[1].Trim('"') }
    }
    return ''
}
function Stop-ProfileEdges([string]$prof) {
    $own = @(Get-ProfileEdges $prof)
    if ($own.Count -eq 0) { return 0 }
    foreach ($p in $own) { try { Stop-Process -Id $p.ProcessId -Force -ErrorAction Stop } catch { } }
    for ($i = 0; $i -lt 25; $i++) {
        Start-Sleep -Milliseconds 100
        if (@(Get-ProfileEdges $prof).Count -eq 0) { break }
    }
    return $own.Count
}
function Ensure-Win32 {
    if ('WbWindow' -as [type]) { return }
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class WbWindow {
    [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
    [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
    [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint a, uint b, bool attach);
    [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
    [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
    public static bool Focus(IntPtr h) {
        if (h == IntPtr.Zero) return false;
        ShowWindowAsync(h, 9);
        IntPtr fg = GetForegroundWindow();
        uint pid;
        uint fgThread = fg != IntPtr.Zero ? GetWindowThreadProcessId(fg, out pid) : 0;
        uint cur = GetCurrentThreadId();
        bool attached = false;
        if (fgThread != 0 && fgThread != cur) attached = AttachThreadInput(cur, fgThread, true);
        keybd_event(0x12, 0, 0, UIntPtr.Zero);
        keybd_event(0x12, 0, 2, UIntPtr.Zero);
        SetWindowPos(h, new IntPtr(-1), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0040);
        SetWindowPos(h, new IntPtr(-2), 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0040);
        BringWindowToTop(h);
        SetForegroundWindow(h);
        if (attached) AttachThreadInput(cur, fgThread, false);
        return GetForegroundWindow() == h;
    }
}
'@ -ErrorAction Stop
}
function Show-ProfileWindow([string]$prof, [string]$wantUrl) {
    $proc = Get-ProfileWindow $prof
    if (-not $proc) { return $false }
    $curUrl = Get-ProfileAppUrl $prof
    if ($wantUrl -and $curUrl -and $curUrl -ne $wantUrl) {
        Say ('旧窗口地址不一致：' + $curUrl)
        return $false
    }
    try {
        Ensure-Win32
        $h = $proc.MainWindowHandle
        [void][WbWindow]::Focus($h)
        Start-Sleep -Milliseconds 300
        if (([WbWindow]::GetForegroundWindow() -ne $h) -or (-not [WbWindow]::IsWindowVisible($h)) -or [WbWindow]::IsIconic($h)) {
            Say '旧窗口未能置前'
            return $false
        }
        $ws = New-Object -ComObject WScript.Shell
        [void]$ws.AppActivate($proc.Id)
        Start-Sleep -Milliseconds 180
        $ws.SendKeys('{F5}')
        Start-Sleep -Milliseconds 700
        $proc.Refresh()
        if (-not $proc.Responding) {
            Say '旧窗口无响应'
            return $false
        }
        return $true
    } catch {
        Say ('旧窗口激活异常：' + $_.Exception.Message)
        return $false
    }
}
function Build-AppUrl([int]$p) {
    $u = "http://127.0.0.1:$p/?app=1"
    try {
        $v = (Get-Content -LiteralPath (Join-Path $app 'VERSION') -Raw -ErrorAction Stop).Trim()
        if ($v) { $u = "http://127.0.0.1:$p/?v=" + [uri]::EscapeDataString($v) + '&app=1' }
    } catch { }
    return $u
}
function Open-Workbench([string]$u, [string]$prof) {
    $edge = @(
        (Join-Path ${env:ProgramFiles} 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe')
    ) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
    if (-not $edge) { return $false }
    if (Show-ProfileWindow $prof $u) {
        Say ('已切回已有窗口并刷新：' + $u)
        return $true
    }
    $stale = Stop-ProfileEdges $prof
    if ($stale -gt 0) { Say ('清理旧窗口残留 ' + $stale + ' 个') }
    $edgeArgs = @("--app=$u", "--user-data-dir=$prof", '--no-first-run', '--no-default-browser-check',
        '--start-maximized', '--disable-session-crashed-bubble', '--disable-features=Translate')
    foreach ($attempt in 1..2) {
        if ($attempt -gt 1) {
            $n = Stop-ProfileEdges $prof
            if ($n -gt 0) { Say ('重试前清理残留 ' + $n + ' 个') }
        }
        try {
            Start-Process -FilePath $edge -ArgumentList $edgeArgs | Out-Null
        } catch {
            Say ('Edge 启动异常：' + $_.Exception.Message)
            continue
        }
        for ($i = 0; $i -lt 24; $i++) {
            Start-Sleep -Milliseconds 250
            if (Get-ProfileWindow $prof) {
                Say ('应用窗口已打开：' + $u)
                return $true
            }
        }
        Say ('Edge 未起窗口（第 ' + $attempt + ' 次）')
    }
    Stop-ProfileEdges $prof | Out-Null
    return $false
}

Say '—— 启动开始 ——'

if ($Check) {
    $win = Get-ProfileWindow $profile
    Say ('8772 页面可读：' + (Test-App 'http://127.0.0.1:8772' 8))
    Say ('8090 工具箱可读：' + (Test-Toolbox))
    Say ('应用窗口：' + $(if ($win) { '已打开（PID ' + $win.Id + '）' } else { '未打开' }))
    Say ('python：' + (Resolve-Python))
    Say ('node：' + (Resolve-Node))
    exit 0
}

if (-not (Test-Path (Join-Path $app 'index.html'))) {
    Fail ('找不到 ' + (Join-Path $app 'index.html') + "`n应用目录不完整，先恢复应用源码。")
}

# 单实例：同一时间只让一个启动器干活，连点多次不会叠出一堆服务
$mutex = New-Object System.Threading.Mutex($false, 'Global\ShouZhongZhiTongLauncher')
$owned = $false
try { $owned = $mutex.WaitOne(12000) } catch { $owned = $false }
if (-not $owned) {
    Say '另一个启动器正在起，等它就绪'
    for ($i = 0; $i -lt 20; $i++) {
        if ((Test-Port $port) -and (Test-App ('http://127.0.0.1:' + $port) 3)) { break }
        Start-Sleep -Milliseconds 500
    }
    $url = Build-AppUrl $port
    if (-not (Open-Workbench $url $profile)) { Start-Process $url; Say ('已用默认浏览器打开：' + $url) }
    Say '已交给已运行的实例'
    exit 0
}

try {
    $py = Resolve-Python
    if (-not $py) { Fail '找不到 python（试过 D:\Tools\Python312\python.exe 与 PATH 里的 python / py）' }
    Say ('python：' + $py)

    if ((Test-Port $port) -and (Test-App ('http://127.0.0.1:' + $port) 3)) {
        Say ('8772 已在跑本工作台，直接复用')
    } else {
        # 只有端口真被占时才去找自己的旧服务；没占就别做慢查询
        if (Test-Port $port) {
            $killed = Stop-OurServers
            if ($killed -gt 0) { Say ('清掉旧静态服务 ' + $killed + ' 个') }
            for ($i = 0; $i -lt 20 -and (Test-Port $port); $i++) { Start-Sleep -Milliseconds 150 }
        }

        try {
            Start-Process -FilePath $py -ArgumentList @('-m', 'http.server', "$port", '--bind', '127.0.0.1') `
                -WorkingDirectory $app -WindowStyle Hidden | Out-Null
        } catch { Fail ('起静态服务失败：' + $_.Exception.Message) }

        # 端口一通就往下走，页面内容在后台再核，不再挡着开窗
        $ready = $false
        for ($i = 0; $i -lt 80; $i++) {
            if (Test-Port $port) { $ready = $true; break }
            Start-Sleep -Milliseconds 100
        }
        if (-not $ready) {
            foreach ($p in 8773..8780) {
                if (Test-Port $p) { continue }
                Start-Process -FilePath $py -ArgumentList @('-m', 'http.server', "$p", '--bind', '127.0.0.1') -WorkingDirectory $app -WindowStyle Hidden | Out-Null
                for ($i = 0; $i -lt 40; $i++) {
                    if (Test-Port $p) { $port = $p; $ready = $true; break }
                    Start-Sleep -Milliseconds 100
                }
                if ($ready) { break }
            }
        }
        if (-not $ready) { Fail ('静态服务起不来：8772-8780 都试过') }
        Say ('静态服务就绪：' + $port)
    }

    $url = Build-AppUrl $port
    $opened = Open-Workbench $url $profile
    if (-not $opened) { Start-Process $url; Say ('已用默认浏览器打开：' + $url) }
    $node = Resolve-Node
    if ($node -and -not (Test-Toolbox)) {
        try {
            Start-Process -FilePath $node -ArgumentList @('server\server.js') -WorkingDirectory $toolbox -WindowStyle Hidden | Out-Null
            Say '工具箱服务已拉起（8090）'
        } catch { Say ('工具箱服务未起：' + $_.Exception.Message) }
    }
    Say '—— 启动结束 ——'
} finally {
    if ($owned) { try { $mutex.ReleaseMutex() } catch { } }
    $mutex.Dispose()
}
