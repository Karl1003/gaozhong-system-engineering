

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

function New-IconBitmap([int]$size) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.Clear([System.Drawing.Color]::Transparent)

  $rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
  $radius = [int]($size * 0.22)
  $path = New-RoundedPath $size $size $radius
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect,
    [System.Drawing.Color]::FromArgb(255, 18, 30, 36),
    [System.Drawing.Color]::FromArgb(255, 35, 50, 60),
    35
  )
  $g.FillPath($brush, $path)

  $barW = [int]($size * 0.10)
  $barH = [int]($size * 0.15)
  $gap = [int]($size * 0.055)
  $totalW = $barW * 3 + $gap * 2
  $startX = [int](($size - $totalW) / 2)
  $barY = [int]($size * 0.70)
  $colors = @(
    [System.Drawing.Color]::FromArgb(255, 14, 138, 134),
    [System.Drawing.Color]::FromArgb(255, 79, 99, 216),
    [System.Drawing.Color]::FromArgb(255, 180, 83, 9)
  )
  for ($i = 0; $i -lt 3; $i++) {
    $x = $startX + $i * ($barW + $gap)
    $r = [int]($barW * 0.45)
    $bp = New-RoundedPath $barW $barH $r
    $bb = New-Object System.Drawing.SolidBrush($colors[$i])
    $g.TranslateTransform($x, $barY)
    $g.FillPath($bb, $bp)
    $g.ResetTransform()
    $bb.Dispose(); $bp.Dispose()
  }

  $fontSize = [float]($size * 0.40)
  $font = New-Object System.Drawing.Font('Microsoft YaHei UI', $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
  $textRect = New-Object System.Drawing.RectangleF(0, [float]($size * 0.04), $size, [float]($size * 0.58))
  $g.DrawString('学', $font, [System.Drawing.Brushes]::White, $textRect, $sf)

  $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(46, 255, 255, 255), [float]([Math]::Max(1, $size * 0.008)))
  $g.DrawPath($pen, $path)

  $pen.Dispose(); $sf.Dispose(); $font.Dispose(); $brush.Dispose(); $path.Dispose(); $g.Dispose()
  return $bmp
}

$sizes = @(512, 256, 192)
foreach ($s in $sizes) {
  $bmp = New-IconBitmap $s
  $out = Join-Path $assets ("app-icon-{0}.png" -f $s)
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Host "PNG $s -> $out"
}

$png256 = Join-Path $assets 'app-icon-256.png'
$ico = Join-Path $assets 'app-icon.ico'
$png = [System.IO.File]::ReadAllBytes($png256)
$ms = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter($ms)
$bw.Write([UInt16]0); $bw.Write([UInt16]1); $bw.Write([UInt16]1)
$bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0)
$bw.Write([UInt16]1); $bw.Write([UInt16]32)
$bw.Write([UInt32]$png.Length); $bw.Write([UInt32]22)
$bw.Write($png); $bw.Flush()
[System.IO.File]::WriteAllBytes($ico, $ms.ToArray())
$bw.Dispose(); $ms.Dispose()
Write-Host "ICO -> $ico"
