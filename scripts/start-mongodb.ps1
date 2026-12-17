# ============================================================
#  Starts the portable MongoDB server used by this backend.
#  No admin rights required. Data persists in:
#    %LOCALAPPDATA%\MongoDB\data
# ============================================================
$ErrorActionPreference = 'Stop'

$base = Join-Path $env:LOCALAPPDATA 'MongoDB'
$dataDir = Join-Path $base 'data'
$logDir = Join-Path $base 'logs'
$logFile = Join-Path $logDir 'mongod.log'
$port = 27017

New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

$serverDir = Get-ChildItem (Join-Path $base 'server-*') -Directory -ErrorAction SilentlyContinue |
  Sort-Object Name -Descending |
  Select-Object -First 1

$mongod = if ($serverDir) {
  Join-Path $serverDir.FullName 'bin\mongod.exe'
} else {
  (Get-Command mongod -ErrorAction SilentlyContinue).Source
}

if (-not $mongod -or -not (Test-Path $mongod)) {
  Write-Host "[X] mongod.exe not found." -ForegroundColor Red
  Write-Host "    Run: powershell -ExecutionPolicy Bypass -File scripts/install-mongodb.ps1" -ForegroundColor Yellow
  exit 1
}

$listening = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if ($listening) {
  Write-Host "[OK] MongoDB is already running on port $port." -ForegroundColor Green
  exit 0
}

Write-Host "[..] Starting MongoDB from $mongod ..." -ForegroundColor Cyan
$process = Start-Process -FilePath $mongod -ArgumentList @(
  '--dbpath', "`"$dataDir`"",
  '--port', "$port",
  '--bind_ip', '127.0.0.1',
  '--logpath', "`"$logFile`"",
  '--logappend'
) -WindowStyle Hidden -PassThru

for ($i = 1; $i -le 40; $i++) {
  Start-Sleep -Milliseconds 500
  if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
    Write-Host "[OK] MongoDB running on mongodb://127.0.0.1:$port (PID $($process.Id))" -ForegroundColor Green
    Write-Host "     Data folder: $dataDir" -ForegroundColor DarkGray
    exit 0
  }
}

Write-Host "[X] MongoDB did not start in time. Check the log:" -ForegroundColor Red
Write-Host "    $logFile" -ForegroundColor Yellow
exit 1
