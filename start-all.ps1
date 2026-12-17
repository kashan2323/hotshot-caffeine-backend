# ============================================================
#  One-command local startup:
#    1. starts MongoDB (portable, no admin)
#    2. seeds the database if it is empty
#    3. starts the API server
#
#  Usage:
#    powershell -ExecutionPolicy Bypass -File start-all.ps1
# ============================================================
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

Write-Host ""
Write-Host "  HOTSHOT CAFFEINE - LOCAL STARTUP" -ForegroundColor Yellow
Write-Host "  --------------------------------" -ForegroundColor DarkGray
Write-Host ""

& (Join-Path $PSScriptRoot 'scripts\start-mongodb.ps1')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "[..] Running idempotent database seed ..." -ForegroundColor Cyan
npm run seed
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "[..] Starting API server ..." -ForegroundColor Cyan
npm start
