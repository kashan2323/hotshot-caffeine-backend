# Stops the portable MongoDB server (port 27017).
$connections = Get-NetTCPConnection -LocalPort 27017 -State Listen -ErrorAction SilentlyContinue

if (-not $connections) {
  Write-Host "[..] MongoDB is not running on port 27017." -ForegroundColor Yellow
  exit 0
}

$pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
foreach ($processId in $pids) {
  $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
  if ($process -and $process.ProcessName -like 'mongod*') {
    Stop-Process -Id $processId -Force
    Write-Host "[OK] Stopped mongod (PID $processId)." -ForegroundColor Green
  }
}
