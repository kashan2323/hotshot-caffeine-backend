# ============================================================
#  Downloads and extracts portable MongoDB Community Server
#  into %LOCALAPPDATA%\MongoDB (no admin / no Windows service).
#
#  Usage:
#    powershell -ExecutionPolicy Bypass -File scripts/install-mongodb.ps1
# ============================================================
$ErrorActionPreference = 'Stop'

$version = '7.0.14'
$base = Join-Path $env:LOCALAPPDATA 'MongoDB'
$target = Join-Path $base "server-$version"
$zipUrl = "https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-$version.zip"
$zipPath = Join-Path $env:TEMP "mongodb-$version.zip"

if (Test-Path (Join-Path $target 'bin\mongod.exe')) {
  Write-Host "[OK] MongoDB $version is already installed at $target" -ForegroundColor Green
  exit 0
}

New-Item -ItemType Directory -Force -Path $base | Out-Null

if (-not (Test-Path $zipPath)) {
  Write-Host "[DL] Downloading MongoDB $version (~620 MB) ..." -ForegroundColor Cyan
  curl.exe -L --retry 3 --retry-delay 2 -o $zipPath $zipUrl
} else {
  Write-Host "[..] Using existing download: $zipPath" -ForegroundColor Yellow
}

Write-Host "[ZIP] Extracting ..." -ForegroundColor Cyan
$extractDir = Join-Path $base 'extract-tmp'
if (Test-Path $extractDir) { Remove-Item -Recurse -Force $extractDir }
New-Item -ItemType Directory -Force -Path $extractDir | Out-Null
Expand-Archive -Path $zipPath -DestinationPath $extractDir -Force

$inner = Get-ChildItem $extractDir -Directory | Select-Object -First 1
if (Test-Path $target) { Remove-Item -Recurse -Force $target }
Move-Item $inner.FullName $target
Remove-Item -Recurse -Force $extractDir

New-Item -ItemType Directory -Force -Path (Join-Path $base 'data') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $base 'logs') | Out-Null

Write-Host "[OK] MongoDB installed at $target" -ForegroundColor Green
Write-Host "     Start it with: powershell -ExecutionPolicy Bypass -File scripts/start-mongodb.ps1" -ForegroundColor DarkGray
