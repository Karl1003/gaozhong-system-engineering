$dir = Join-Path $PSScriptRoot 'icons\commons'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) WorkbenchLabProbe/1.0'
$files = @(
  @{ slug='cylinder-dbcls-mono'; url='https://upload.wikimedia.org/wikipedia/commons/7/74/202003_Laboratory_instrument_graduated_cylinder_mono.svg' },
  @{ slug='volumetric-flask-pd'; url='https://upload.wikimedia.org/wikipedia/commons/a/a9/Volumetric_flask_icon.svg' },
  @{ slug='rack-nih'; url='https://upload.wikimedia.org/wikipedia/commons/1/10/Test_Tube_Rack_%28NIH_BioArt_516_-_636554%29.svg' },
  @{ slug='burette-pd'; url='https://upload.wikimedia.org/wikipedia/commons/4/4b/Burette.svg' }
)
foreach ($f in $files) {
  $dest = Join-Path $dir ($f.slug + '.svg')
  if ((Test-Path $dest) -and (Get-Item $dest).Length -gt 100) { "{0}  skip" -f $f.slug; continue }
  for ($try = 1; $try -le 3; $try++) {
    try {
      Invoke-WebRequest -Uri $f.url -OutFile $dest -UserAgent $ua -TimeoutSec 60
      "{0}  {1} B" -f $f.slug, (Get-Item $dest).Length
      break
    } catch {
      "retry $try $($f.slug)"
      Start-Sleep -Seconds 2
    }
  }
}
