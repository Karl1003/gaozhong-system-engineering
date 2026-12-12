

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$index = Join-Path $root 'index.html'
$runtime = Join-Path $root 'runtime'
if (-not (Test-Path -LiteralPath $index)) { throw "找不到工作台入口：$index" }
if (-not (Test-Path -LiteralPath $runtime)) { New-Item -ItemType Directory -Path $runtime | Out-Null }

function Write-LaunchLog([string]$message) {
  try { Add-Content -LiteralPath (Join-Path $runtime 'launch.log') -Value ("[{0}] {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $message) -Encoding utf8 } catch {}
}

$candidates = @()
if (${env:ProgramFiles(x86)}) { $candidates += (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe') }
if ($env:ProgramFiles) { $candidates += (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe') }
if ($env:SystemDrive) {
  $candidates += (Join-Path $env:SystemDrive 'Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
  $candidates += (Join-Path $env:SystemDrive 'Program Files\Microsoft\Edge\Application\msedge.exe')
}
$candidates = $candidates | Where-Object { $_ -and (Test-Path -LiteralPath $_) }

$edge = $candidates | Select-Object -First 1
$uri = ([System.Uri]::new($index)).AbsoluteUri
$profile = Join-Path $env:LOCALAPPDATA 'XueYeWorkbench\EdgeProfile'
if (-not (Test-Path -LiteralPath $profile)) { New-Item -ItemType Directory -Path $profile -Force | Out-Null }

if ($edge) {
  $edgeArgs = @(
    "--app=$uri",
    '--window-size=1440,900',
    "--user-data-dir=$profile",
    '--no-first-run',
    '--disable-features=msEdgeFirstRunExperience'
  )
  Write-LaunchLog ("edge=" + $edge + " uri=" + $uri)
  Start-Process -FilePath $edge -ArgumentList $edgeArgs -WorkingDirectory $root | Out-Null
} else {
  Write-LaunchLog "Edge not found; fallback to default browser"
  Start-Process -FilePath $index | Out-Null
}
