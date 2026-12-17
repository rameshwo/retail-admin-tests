param(
    [string]$TestFile = "tests/touch-events.spec.ts"
)

$ErrorActionPreference = "Stop"

Set-Location "D:\retail-admin-tests\retail-admin-tests"

Write-Host "`n==========================================" -ForegroundColor Cyan
Write-Host " POSAPT PLAYWRIGHT VIDEO RECORDING" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# Validate test file
if (-not (Test-Path $TestFile)) {
    throw "Test file not found: $TestFile"
}

# Run test with video recording enabled
Write-Host "`n[1/4] Running Playwright test..." -ForegroundColor Yellow

npx playwright test $TestFile --project=desktop-chrome --video=on

$testExitCode = $LASTEXITCODE

# Find generated videos
Write-Host "`n[2/4] Searching for video files..." -ForegroundColor Yellow

$videos = @(
    Get-ChildItem ".\test-results" -Filter "video.webm" -Recurse -File |
    Sort-Object LastWriteTime -Descending
)

if ($videos.Count -eq 0) {
    Write-Host "`nNo video files were generated." -ForegroundColor Red
    Write-Host "Check test-results and Playwright output."
    
    if ($testExitCode -ne 0) {
        exit $testExitCode
    }

    exit 1
}

# Display generated videos
Write-Host "`n[3/4] Generated video files:" -ForegroundColor Green

foreach ($video in $videos) {
    Write-Host "`n$($video.FullName)" -ForegroundColor White
}

# Open newest video
$newestVideo = $videos[0]

Write-Host "`n[4/4] Opening newest video..." -ForegroundColor Yellow

Start-Process -FilePath $newestVideo.FullName

# Final test status
if ($testExitCode -ne 0) {
    Write-Host "`nRESULT: TEST FAILED. Review video and report." -ForegroundColor Red
    exit $testExitCode
}

Write-Host "`nRESULT: TEST PASSED." -ForegroundColor Green
Write-Host "Video: $($newestVideo.FullName)" -ForegroundColor Green
