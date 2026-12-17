param(
    [string]$TestFile = "tests/touch-events.spec.ts"
)

$ErrorActionPreference = "Stop"

Set-Location "D:\retail-admin-tests\retail-admin-tests"

Write-Host "`n=== PLAYWRIGHT TRACE RUNNER ===" -ForegroundColor Cyan

if (-not (Test-Path $TestFile)) {
    throw "Test file not found: $TestFile"
}

# Run test with tracing enabled
Write-Host "`nRunning test with trace recording..." -ForegroundColor Yellow

npx playwright test $TestFile --project=desktop-chrome --trace on

$testExitCode = $LASTEXITCODE

# Find newest trace
$trace = Get-ChildItem ".\test-results" -Filter "trace.zip" -Recurse -File |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1

if ($null -eq $trace) {
    Write-Host "`nNo trace.zip was generated." -ForegroundColor Red
    Write-Host "Check the test output and test-results folder."
    exit 1
}

Write-Host "`nTrace found:" -ForegroundColor Green
Write-Host $trace.FullName

# Open Trace Viewer
Write-Host "`nOpening Playwright Trace Viewer..." -ForegroundColor Cyan

npx playwright show-trace $trace.FullName

if ($testExitCode -ne 0) {
    Write-Host "`nTest run had failures. Inspect the trace for debugging." -ForegroundColor Red
    exit $testExitCode
}

Write-Host "`nTest run completed successfully." -ForegroundColor Green
