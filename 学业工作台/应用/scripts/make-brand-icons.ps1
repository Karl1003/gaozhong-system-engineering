

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$assets = Join-Path $root 'assets'
if (-not (Test-Path -LiteralPath $assets)) { New-Item -ItemType Directory -Path $assets | Out-Null }

function New-RoundedPath([int]$w, [int]$h, [int]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $p.AddArc(0, 0, $r * 2, $r * 2, 180, 90)
  $p.AddArc($w - $r * 2, 0, $r * 2, $r * 2, 270, 90)
  $p.AddArc($w - $r * 2, $h - $r * 2, $r * 2, $r * 2, 0, 90)
  $p.AddArc(0, $h - $r * 2, $r * 2, $r * 2, 90, 90)
  $p.CloseFigure()
  return $p
}
function New-Canvas([int]$size, [System.Drawing.Color]$c1, [System.Drawing.Color]$c2) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::Transparent)
  $rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
  $path = New-RoundedPath $size $size ([int]($size * 0.22))
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $c1, $c2, 35)
  $g.FillPath($brush, $path)
  return @($bmp, $g, $path, $brush)
}
function New-Pen([System.Drawing.Color]$color, [float]$width) {
  $p = New-Object System.Drawing.Pen($color, $width)
  $p.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $p.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  return $p
}
function Save-IconSet($bmp, [string]$baseName, [string]$icoName) {
  foreach ($s in @(512, 256, 192)) {
    $clone = New-Object System.Drawing.Bitmap($bmp, $s, $s)
    $out = Join-Path $assets ("{0}-{1}.png" -f $baseName, $s)
    $clone.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
    $clone.Dispose()
  }
  $png = [System.IO.File]::ReadAllBytes((Join-Path $assets ("{0}-256.png" -f $baseName)))
  $ms = New-Object System.IO.MemoryStream
  $bw = New-Object System.IO.BinaryWriter($ms)
  $bw.Write([UInt16]0); $bw.Write([UInt16]1); $bw.Write([UInt16]1)
  $bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0)
  $bw.Write([UInt16]1); $bw.Write([UInt16]32)
  $bw.Write([UInt32]$png.Length); $bw.Write([UInt32]22)
  $bw.Write($png); $bw.Flush()
  [System.IO.File]::WriteAllBytes((Join-Path $assets $icoName), $ms.ToArray())
  $bw.Dispose(); $ms.Dispose()
}

$S = 512.0
$gold = [System.Drawing.Color]::FromArgb(255, 212, 175, 55)
$ivory = [System.Drawing.Color]::FromArgb(255, 248, 241, 224)
$teal = [System.Drawing.Color]::FromArgb(255, 14, 138, 134)

$c = New-Canvas 512 ([System.Drawing.Color]::FromArgb(255, 16, 28, 34)) ([System.Drawing.Color]::FromArgb(255, 42, 59, 66))
$bmp=$c[0]; $g=$c[1]; $path=$c[2]; $brush=$c[3]
$penGold = New-Pen $gold ([float]($S * 0.012))
$penIvory = New-Pen $ivory ([float]($S * 0.016))
$g.DrawEllipse($penGold, [float]($S * 0.20), [float]($S * 0.20), [float]($S * 0.60), [float]($S * 0.60))
$g.DrawEllipse($penIvory, [float]($S * 0.33), [float]($S * 0.33), [float]($S * 0.34), [float]($S * 0.34))
$dot = New-Object System.Drawing.SolidBrush($gold)
$g.FillEllipse($dot, [float]($S * 0.46), [float]($S * 0.46), [float]($S * 0.08), [float]($S * 0.08))
$penGold.Dispose(); $penIvory.Dispose(); $dot.Dispose(); $brush.Dispose(); $path.Dispose(); $g.Dispose()
Save-IconSet $bmp 'app-icon' 'app-icon.ico'
$bmp.Dispose()

$c = New-Canvas 512 ([System.Drawing.Color]::FromArgb(255, 246, 238, 223)) ([System.Drawing.Color]::FromArgb(255, 234, 220, 196))
$bmp=$c[0]; $g=$c[1]; $path=$c[2]; $brush=$c[3]
$penTeal = New-Pen $teal ([float]($S * 0.015))
$eye = New-Object System.Drawing.Drawing2D.GraphicsPath
$eye.StartFigure()
$eye.AddBezier([float]($S*0.12), [float]($S*0.50), [float]($S*0.28), [float]($S*0.28), [float]($S*0.72), [float]($S*0.28), [float]($S*0.88), [float]($S*0.50))
$eye.AddBezier([float]($S*0.88), [float]($S*0.50), [float]($S*0.72), [float]($S*0.72), [float]($S*0.28), [float]($S*0.72), [float]($S*0.12), [float]($S*0.50))
$eye.CloseFigure()
$g.DrawPath($penTeal, $eye)
$g.DrawEllipse($penTeal, [float]($S * 0.40), [float]($S * 0.40), [float]($S * 0.20), [float]($S * 0.20))
$goldBrush = New-Object System.Drawing.SolidBrush($gold)
$g.FillEllipse($goldBrush, [float]($S * 0.465), [float]($S * 0.465), [float]($S * 0.07), [float]($S * 0.07))
$eye.Dispose(); $penTeal.Dispose(); $goldBrush.Dispose(); $brush.Dispose(); $path.Dispose(); $g.Dispose()
Save-IconSet $bmp 'product-knowledge' 'product-knowledge.ico'
$bmp.Dispose()

$c = New-Canvas 512 ([System.Drawing.Color]::FromArgb(255, 41, 52, 120)) ([System.Drawing.Color]::FromArgb(255, 79, 99, 216))
$bmp=$c[0]; $g=$c[1]; $path=$c[2]; $brush=$c[3]
$penIvory = New-Pen $ivory ([float]($S * 0.014))
$penGold = New-Pen $gold ([float]($S * 0.012))
$g.DrawRectangle($penIvory, [float]($S * 0.27), [float]($S * 0.27), [float]($S * 0.46), [float]($S * 0.46))
$g.DrawEllipse($penGold, [float]($S * 0.20), [float]($S * 0.20), [float]($S * 0.60), [float]($S * 0.60))
$dot = New-Object System.Drawing.SolidBrush($ivory)
$g.FillEllipse($dot, [float]($S * 0.47), [float]($S * 0.47), [float]($S * 0.06), [float]($S * 0.06))
$penIvory.Dispose(); $penGold.Dispose(); $dot.Dispose(); $brush.Dispose(); $path.Dispose(); $g.Dispose()
Save-IconSet $bmp 'product-toolbox' 'product-toolbox.ico'
$bmp.Dispose()

$c = New-Canvas 512 ([System.Drawing.Color]::FromArgb(255, 74, 36, 10)) ([System.Drawing.Color]::FromArgb(255, 180, 83, 9))
$bmp=$c[0]; $g=$c[1]; $path=$c[2]; $brush=$c[3]
$penIvory = New-Pen $ivory ([float]($S * 0.016))
$penGold = New-Pen $gold ([float]($S * 0.012))
$g.DrawLine($penIvory, [float]($S * 0.18), [float]($S * 0.22), [float]($S * 0.82), [float]($S * 0.22))
$g.DrawLine($penIvory, [float]($S * 0.50), [float]($S * 0.22), [float]($S * 0.50), [float]($S * 0.64))
$bob = @(
  (New-Object System.Drawing.PointF([float]($S * 0.50), [float]($S * 0.62))),
  (New-Object System.Drawing.PointF([float]($S * 0.41), [float]($S * 0.78))),
  (New-Object System.Drawing.PointF([float]($S * 0.59), [float]($S * 0.78)))
)
$g.FillPolygon([System.Drawing.Brushes]::White, $bob)
$g.DrawPolygon($penIvory, $bob)
$g.DrawEllipse($penGold, [float]($S * 0.47), [float]($S * 0.15), [float]($S * 0.06), [float]($S * 0.06))
$penIvory.Dispose(); $penGold.Dispose(); $brush.Dispose(); $path.Dispose(); $g.Dispose()
Save-IconSet $bmp 'product-build' 'product-build.ico'
$bmp.Dispose()

Write-Host 'OK  app / knowledge / toolbox / build 四套抽象图标已生成（无汉字）'
