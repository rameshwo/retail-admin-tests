
[CmdletBinding()]
param(
    [switch]$AuditOnly,
    [switch]$RunTests,
    [switch]$OpenReport
)

$ErrorActionPreference = "Continue"
Set-Location $PSScriptRoot

$Root      = $PSScriptRoot
$AuditDir  = Join-Path $Root "qa-audit"
$ReportDir = Join-Path $Root "playwright-report"
$ResultsDir = Join-Path $Root "test-results"
$Stamp     = Get-Date -Format "yyyyMMdd-HHmmss"

New-Item -ItemType Directory -Force -Path $AuditDir | Out-Null

$Checks = [System.Collections.Generic.List[object]]::new()
$Warnings = [System.Collections.Generic.List[string]]::new()
$Errors = [System.Collections.Generic.List[string]]::new()
$TypeExit = $null
$TestExit = $null

function Add-Check {
    param(
        [string]$Area,
        [string]$Name,
        [string]$Status,
        [string]$Details
    )

    $Checks.Add([PSCustomObject]@{
        Area = $Area
        Name = $Name
        Status = $Status
        Details = $Details
    })

    $Color = switch ($Status) {
        "PASS" { "Green" }
        "WARN" { "Yellow" }
        default { "Red" }
    }

    Write-Host "[$Status] [$Area] $Name : $Details" -ForegroundColor $Color
}

function Get-RelativePath {
    param([string]$Path)
    return $Path.Substring($Root.Length).TrimStart('\')
}

Write-Host "`n==============================================" -ForegroundColor Cyan
Write-Host " POSAPT RETAIL ADMIN - MASTER QA RUNNER" -ForegroundColor Cyan
Write-Host "=============================================="
Write-Host "Project: $Root"
Write-Host "Started: $(Get-Date)"

# Prevent overlapping runs of this master script.
$LockPath = Join-Path $Root ".qa-master.lock"

try {
    $Lock = [System.IO.File]::Open(
        $LockPath,
        [System.IO.FileMode]::CreateNew,
        [System.IO.FileAccess]::Write,
        [System.IO.FileShare]::None
    )
}
catch {
    Write-Host "Another master QA run may already be active." -ForegroundColor Red
    Write-Host "Check running PowerShell and Playwright processes before retrying."
    exit 2
}

try {

    # 1. COMPLETE INVENTORY
    Write-Host "`n[1/12] DIRECTORY AND FILE INVENTORY" -ForegroundColor Cyan

    $ExcludedInventory = @(
        ".git"
    )

    $AllDirectories = @(
        Get-ChildItem -LiteralPath $Root -Directory -Recurse -Force -ErrorAction SilentlyContinue |
        Where-Object {
            $Relative = Get-RelativePath $_.FullName
            $Parts = $Relative -split '\\'
            -not ($Parts | Where-Object { $ExcludedInventory -contains $_ })
        }
    )

    $AllFiles = @(
        Get-ChildItem -LiteralPath $Root -File -Recurse -Force -ErrorAction SilentlyContinue |
        Where-Object {
            $Relative = Get-RelativePath $_.FullName
            $Parts = $Relative -split '\\'
            -not ($Parts | Where-Object { $ExcludedInventory -contains $_ })
        }
    )

    $AllFiles |
        ForEach-Object {
            [PSCustomObject]@{
                Path = Get-RelativePath $_.FullName
                Name = $_.Name
                Extension = $_.Extension
                SizeBytes = $_.Length
                SizeKB = [math]::Round($_.Length / 1KB, 2)
                LastModified = $_.LastWriteTime
                IsEmpty = ($_.Length -eq 0)
                Hidden = [bool]($_.Attributes -band [IO.FileAttributes]::Hidden)
            }
        } |
        Export-Csv (Join-Path $AuditDir "all-files-$Stamp.csv") -NoTypeInformation

    $AllDirectories |
        ForEach-Object {
            [PSCustomObject]@{
                Path = Get-RelativePath $_.FullName
                Name = $_.Name
                Parent = Split-Path (Get-RelativePath $_.FullName) -Parent
                LastModified = $_.LastWriteTime
                Hidden = [bool]($_.Attributes -band [IO.FileAttributes]::Hidden)
            }
        } |
        Export-Csv (Join-Path $AuditDir "all-folders-$Stamp.csv") -NoTypeInformation

    Add-Check "Inventory" "Directories" "PASS" "$($AllDirectories.Count) folders"
    Add-Check "Inventory" "Files" "PASS" "$($AllFiles.Count) files"

    # 2. FOLDER SUMMARY
    Write-Host "`n[2/12] FOLDER SUMMARY" -ForegroundColor Cyan

    $FolderSummary = foreach ($Dir in @($Root) + @($AllDirectories.FullName)) {
        $FolderFiles = @(
            $AllFiles | Where-Object {
                (Split-Path $_.FullName -Parent) -eq $Dir
            }
        )

        [PSCustomObject]@{
            Folder = if ($Dir -eq $Root) { "." } else { Get-RelativePath $Dir }
            FileCount = $FolderFiles.Count
            TotalBytes = ($FolderFiles | Measure-Object Length -Sum).Sum
            EmptyFiles = @($FolderFiles | Where-Object Length -eq 0).Count
        }
    }

    $FolderSummary |
        Export-Csv (Join-Path $AuditDir "folder-summary-$Stamp.csv") -NoTypeInformation

    Add-Check "Folders" "Folder summaries" "PASS" "$($FolderSummary.Count) folders summarized"

    # 3. EMPTY FILES
    Write-Host "`n[3/12] EMPTY FILE AUDIT" -ForegroundColor Cyan

    $EmptyFiles = @($AllFiles | Where-Object Length -eq 0)

    $EmptyFiles |
        Select-Object FullName, Length, LastWriteTime |
        Export-Csv (Join-Path $AuditDir "empty-files-$Stamp.csv") -NoTypeInformation

    if ($EmptyFiles.Count -gt 0) {
        Add-Check "Files" "Empty files" "WARN" "$($EmptyFiles.Count) empty files"
        $Warnings.Add("Review empty-files-$Stamp.csv. No empty files were deleted.")
    }
    else {
        Add-Check "Files" "Empty files" "PASS" "None found"
    }

    # 4. EXACT DUPLICATE AUDIT
    Write-Host "`n[4/12] SHA256 DUPLICATE AUDIT" -ForegroundColor Cyan

    $HashExcluded = @(
        "node_modules", ".git", ".auth", "backups",
        "playwright-report", "test-results", "qa-audit",
        "coverage", "dist"
    )

    $HashCandidates = @(
        $AllFiles | Where-Object {
            $Relative = Get-RelativePath $_.FullName
            $Parts = $Relative -split '\\'
            -not ($Parts | Where-Object { $HashExcluded -contains $_ }) -and
            $_.Name -notmatch '^\.env'
        }
    )

    $HashRows = [System.Collections.Generic.List[object]]::new()
    $SkippedHashes = [System.Collections.Generic.List[object]]::new()

    foreach ($File in $HashCandidates) {
        try {
            $Hash = Get-FileHash -LiteralPath $File.FullName -Algorithm SHA256 -ErrorAction Stop

            $HashRows.Add([PSCustomObject]@{
                SHA256 = $Hash.Hash
                Path = Get-RelativePath $File.FullName
                SizeBytes = $File.Length
            })
        }
        catch {
            $SkippedHashes.Add([PSCustomObject]@{
                Path = Get-RelativePath $File.FullName
                Reason = $_.Exception.Message
            })
        }
    }

    $HashGroups = @(
        $HashRows | Group-Object SHA256 | Where-Object Count -gt 1
    )

    $DuplicateRows = foreach ($Group in $HashGroups) {
        foreach ($Item in $Group.Group) {
            [PSCustomObject]@{
                SHA256 = $Group.Name
                GroupCount = $Group.Count
                Path = $Item.Path
            }
        }
    }

    $DuplicateRows |
        Export-Csv (Join-Path $AuditDir "duplicates-$Stamp.csv") -NoTypeInformation

    $SkippedHashes |
        Export-Csv (Join-Path $AuditDir "hash-skipped-$Stamp.csv") -NoTypeInformation

    Add-Check "Duplicates" "Exact duplicate groups" $(if ($HashGroups.Count) { "WARN" } else { "PASS" }) "$($HashGroups.Count) groups"
    Add-Check "Duplicates" "Skipped hashes" $(if ($SkippedHashes.Count) { "WARN" } else { "PASS" }) "$($SkippedHashes.Count) files"

    # 5. SENSITIVE FILE INVENTORY
    Write-Host "`n[5/12] SECURITY AUDIT" -ForegroundColor Cyan

    $SensitiveFiles = @(
        $AllFiles | Where-Object {
            $_.Name -match '^\.env($|\.)' -or
            $_.Name -in @("storageState.json", "credentials.json") -or
            $_.FullName -match '\\\.auth\\'
        }
    )

    $SensitiveFiles |
        ForEach-Object {
            [PSCustomObject]@{
                Path = Get-RelativePath $_.FullName
                Name = $_.Name
                SizeBytes = $_.Length
            }
        } |
        Export-Csv (Join-Path $AuditDir "sensitive-files-$Stamp.csv") -NoTypeInformation

    if (Test-Path ".\.gitignore") {
        $GitIgnore = Get-Content ".\.gitignore" -Raw

        foreach ($Pattern in @(".env", ".auth", "test-results", "playwright-report")) {
            if ($GitIgnore -match [regex]::Escape($Pattern)) {
                Add-Check "Security" "$Pattern ignore rule" "PASS" "Pattern detected"
            }
            else {
                Add-Check "Security" "$Pattern ignore rule" "WARN" "Review .gitignore"
            }
        }
    }
    else {
        Add-Check "Security" ".gitignore" "WARN" "Missing"
    }

    Add-Check "Security" "Sensitive inventory" "PASS" "$($SensitiveFiles.Count) paths listed; contents not read"

    # 6. PACKAGE VALIDATION
    Write-Host "`n[6/12] PACKAGE CONFIGURATION" -ForegroundColor Cyan

    $Package = $null

    try {
        $Package = Get-Content ".\package.json" -Raw | ConvertFrom-Json

        $Package.scripts.PSObject.Properties |
            ForEach-Object {
                [PSCustomObject]@{
                    Script = $_.Name
                    Command = $_.Value
                }
            } |
            Export-Csv (Join-Path $AuditDir "npm-scripts-$Stamp.csv") -NoTypeInformation

        Add-Check "Package" "package.json" "PASS" "Valid JSON"

        if (Test-Path ".\package-lock.json") {
            Add-Check "Package" "package-lock.json" "PASS" "Found"
        }
        else {
            Add-Check "Package" "package-lock.json" "WARN" "Missing"
        }
    }
    catch {
        Add-Check "Package" "package.json" "FAIL" $_.Exception.Message
        $Errors.Add("package.json is invalid.")
    }

    # 7. PLAYWRIGHT CONFIGURATION
    Write-Host "`n[7/12] PLAYWRIGHT CONFIGURATION" -ForegroundColor Cyan

    if (Test-Path ".\playwright.config.ts") {
        $ConfigLines = Get-Content ".\playwright.config.ts"
        $ReporterLines = @(Select-String -Path ".\playwright.config.ts" -Pattern '^\s*reporter\s*:')

        $ConfigLines |
            Set-Content (Join-Path $AuditDir "playwright-config-$Stamp.txt")

        $ReporterLines |
            Select-Object LineNumber, Line |
            Export-Csv (Join-Path $AuditDir "reporter-properties-$Stamp.csv") -NoTypeInformation

        if ($ReporterLines.Count -eq 1) {
            Add-Check "Playwright" "Reporter declarations" "PASS" "One declaration found"
        }
        else {
            Add-Check "Playwright" "Reporter declarations" "FAIL" "$($ReporterLines.Count) declarations found"
            $Errors.Add("Fix reporter declarations in playwright.config.ts.")
        }

        foreach ($Setting in @("video", "screenshot", "trace", "projects", "testDir")) {
            if ($ConfigLines -match $Setting) {
                Add-Check "Playwright" $Setting "PASS" "Detected"
            }
            else {
                Add-Check "Playwright" $Setting "WARN" "Not detected"
            }
        }
    }
    else {
        Add-Check "Playwright" "Configuration" "FAIL" "playwright.config.ts missing"
        $Errors.Add("Playwright configuration missing.")
    }

    # 8. TEST SOURCE INVENTORY
    Write-Host "`n[8/12] TEST SOURCE AUDIT" -ForegroundColor Cyan

    $TestFiles = @(
        $AllFiles | Where-Object {
            $_.FullName -match '\\tests\\' -and
            $_.Extension -in @(".ts", ".js", ".mjs", ".cjs")
        }
    )

    $TestFiles |
        Select-Object FullName, Length, LastWriteTime |
        Export-Csv (Join-Path $AuditDir "test-files-$Stamp.csv") -NoTypeInformation

    Add-Check "Tests" "Test source files" "PASS" "$($TestFiles.Count) files"

    # 9. EVIDENCE INVENTORY
    Write-Host "`n[9/12] TEST EVIDENCE AUDIT" -ForegroundColor Cyan

    $EvidenceFiles = @()

    if (Test-Path $ResultsDir) {
        $EvidenceFiles = @(
            Get-ChildItem $ResultsDir -Recurse -File -Force -ErrorAction SilentlyContinue
        )
    }

    $EvidenceSummary = [PSCustomObject]@{
        TotalFiles = $EvidenceFiles.Count
        Screenshots = @($EvidenceFiles | Where-Object Extension -in @(".png", ".jpg", ".jpeg")).Count
        Videos = @($EvidenceFiles | Where-Object Extension -in @(".webm", ".mp4")).Count
        Traces = @($EvidenceFiles | Where-Object Extension -eq ".zip").Count
        Other = @($EvidenceFiles | Where-Object Extension -notin @(".png", ".jpg", ".jpeg", ".webm", ".mp4", ".zip")).Count
    }

    $EvidenceSummary |
        ConvertTo-Json |
        Set-Content (Join-Path $AuditDir "evidence-$Stamp.json")

    Add-Check "Evidence" "Test results" "PASS" "$($EvidenceSummary.TotalFiles) files"

    # 10. TYPESCRIPT VALIDATION
    Write-Host "`n[10/12] TYPESCRIPT VALIDATION" -ForegroundColor Cyan

    if ($Package -and $Package.scripts -and $Package.scripts.check) {
        npm run check
        $TypeExit = $LASTEXITCODE

        if ($TypeExit -eq 0) {
            Add-Check "TypeScript" "Compilation" "PASS" "No TypeScript errors"
        }
        else {
            Add-Check "TypeScript" "Compilation" "FAIL" "Exit code $TypeExit"
            $Errors.Add("TypeScript validation failed.")
        }
    }
    else {
        Add-Check "TypeScript" "Compilation" "FAIL" "npm check script missing"
        $Errors.Add("Cannot validate TypeScript.")
    }

    # 11. OPTIONAL TEST EXECUTION
    Write-Host "`n[11/12] PLAYWRIGHT TEST EXECUTION" -ForegroundColor Cyan

    if ($RunTests -and -not $AuditOnly) {

        if ($null -eq $TypeExit -or $TypeExit -ne 0 -or $Errors.Count -gt 0) {
            Add-Check "Playwright" "Execution" "WARN" "Tests skipped because validation failed"
        }
        elseif (-not ($Package.scripts.PSObject.Properties.Name -contains "test:modules")) {
            Add-Check "Playwright" "Execution" "FAIL" "test:modules script missing"
            $Errors.Add("Safe module test script missing.")
        }
        else {
            Write-Host "Running test:modules. Review its tests for UAT side effects before using this option." -ForegroundColor Yellow

            npm run test:modules
            $TestExit = $LASTEXITCODE

            if ($TestExit -eq 0) {
                Add-Check "Playwright" "Execution" "PASS" "Module tests passed"
            }
            else {
                Add-Check "Playwright" "Execution" "FAIL" "Exit code $TestExit"
                $Errors.Add("Playwright module tests failed.")
            }
        }
    }
    else {
        Add-Check "Playwright" "Execution" "WARN" "Audit only; no tests executed"
    }

    # 12. FINAL REPORTS
    Write-Host "`n[12/12] GENERATING MASTER REPORTS" -ForegroundColor Cyan

    $Summary = [PSCustomObject]@{
        Project = $Root
        Completed = (Get-Date).ToString("o")
        Folders = $AllDirectories.Count
        Files = $AllFiles.Count
        TestFiles = $TestFiles.Count
        EmptyFiles = $EmptyFiles.Count
        HashedFiles = $HashRows.Count
        DuplicateGroups = $HashGroups.Count
        SkippedHashes = $SkippedHashes.Count
        Evidence = $EvidenceSummary
        Checks = @($Checks)
        Warnings = @($Warnings)
        Errors = @($Errors)
        TypeScriptExitCode = $TypeExit
        PlaywrightExitCode = $TestExit
    }

    $Summary |
        ConvertTo-Json -Depth 12 |
        Set-Content (Join-Path $AuditDir "master-audit-$Stamp.json") -Encoding UTF8

    $Markdown = @(
        "# POSAPT RETAIL ADMIN - MASTER QA AUDIT",
        "",
        "Completed: $(Get-Date)",
        "Project: $Root",
        "",
        "## Inventory",
        "- Folders: $($AllDirectories.Count)",
        "- Files: $($AllFiles.Count)",
        "- Tests: $($TestFiles.Count)",
        "- Empty files: $($EmptyFiles.Count)",
        "- Duplicate groups: $($HashGroups.Count)",
        "- Skipped hashes: $($SkippedHashes.Count)",
        "",
        "## Results",
        "",
        "| Area | Check | Status | Details |",
        "|---|---|---|---|"
    )

    foreach ($Check in $Checks) {
        $Details = $Check.Details -replace '\|', '/'
        $Markdown += "| $($Check.Area) | $($Check.Name) | $($Check.Status) | $Details |"
    }

    $Markdown += ""
    $Markdown += "## Warnings"
    foreach ($Warning in $Warnings) { $Markdown += "- $Warning" }

    $Markdown += ""
    $Markdown += "## Errors"
    foreach ($ErrorItem in $Errors) { $Markdown += "- $ErrorItem" }

    $Markdown += ""
    $Markdown += "## Safety"
    $Markdown += "- No source files were deleted or merged."
    $Markdown += "- Sensitive file contents were not read."
    $Markdown += "- Generated evidence was preserved."
    $Markdown += "- Duplicate files require manual review."

    $Markdown |
        Set-Content (Join-Path $AuditDir "master-audit-$Stamp.md") -Encoding UTF8

    $Checks |
        Export-Csv (Join-Path $AuditDir "all-checks-$Stamp.csv") -NoTypeInformation

    Write-Host "`n==============================================" -ForegroundColor Cyan
    Write-Host " FINAL MASTER QA SUMMARY" -ForegroundColor Cyan
    Write-Host "=============================================="
    Write-Host "Folders: $($AllDirectories.Count)"
    Write-Host "Files: $($AllFiles.Count)"
    Write-Host "Test files: $($TestFiles.Count)"
    Write-Host "Empty files: $($EmptyFiles.Count)"
    Write-Host "Duplicate groups: $($HashGroups.Count)"
    Write-Host "Skipped hashes: $($SkippedHashes.Count)"
    Write-Host "Reports: $AuditDir"

    $FinalFailure = (
        $Errors.Count -gt 0 -or
        ($null -ne $TypeExit -and $TypeExit -ne 0) -or
        ($null -ne $TestExit -and $TestExit -ne 0)
    )

    if ($OpenReport -and (Test-Path $ReportDir)) {
        npx playwright show-report $ReportDir
    }

    if ($FinalFailure) {
        Write-Host "`nFINAL STATUS: FAILED - Review reports." -ForegroundColor Red
        exit 1
    }

    Write-Host "`nFINAL STATUS: PASSED - Audit completed." -ForegroundColor Green
    exit 0

}
finally {
    if ($null -ne $Lock) {
        $Lock.Dispose()
    }

    if (Test-Path $LockPath) {
        Remove-Item -LiteralPath $LockPath -Force -ErrorAction SilentlyContinue
    }
}
