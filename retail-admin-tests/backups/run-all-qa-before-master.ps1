
[CmdletBinding()]
param(
    [switch]$RunTests,
    [switch]$AuditOnly,
    [switch]$OpenReport
)

$ErrorActionPreference = "Continue"
Set-Location $PSScriptRoot

$Root = (Get-Location).Path
$AuditDir = Join-Path $Root "qa-audit"
$ReportDir = Join-Path $Root "playwright-report"
$ResultsDir = Join-Path $Root "test-results"
$Stamp = Get-Date -Format "yyyyMMdd-HHmmss"

New-Item -ItemType Directory -Force -Path $AuditDir | Out-Null

$Checks = [System.Collections.Generic.List[object]]::new()
$Warnings = [System.Collections.Generic.List[string]]::new()
$Errors = [System.Collections.Generic.List[string]]::new()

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

Write-Host "`n==============================================" -ForegroundColor Cyan
Write-Host " POSAPT RETAIL ADMIN - COMPLETE PROJECT AUDIT" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "Project: $Root"

# ------------------------------------------------
# 1. COMPLETE DIRECTORY INVENTORY
# ------------------------------------------------

Write-Host "`n[1/12] DIRECTORY INVENTORY" -ForegroundColor Cyan

$AllDirectories = @(
    Get-ChildItem -LiteralPath $Root -Directory -Recurse -Force `
        -ErrorAction SilentlyContinue
)

$DirectoryRows = foreach ($Dir in $AllDirectories) {
    $Relative = $Dir.FullName.Substring($Root.Length).TrimStart('\')

    [PSCustomObject]@{
        Folder = $Relative
        Parent = Split-Path $Relative -Parent
        Name = $Dir.Name
        LastModified = $Dir.LastWriteTime
        Hidden = [bool]($Dir.Attributes -band [IO.FileAttributes]::Hidden)
    }
}

$DirectoryRows |
    Export-Csv (Join-Path $AuditDir "all-folders.csv") -NoTypeInformation

Add-Check "Folders" "Directory inventory" "PASS" `
    "$($AllDirectories.Count) subfolders inventoried"

# ------------------------------------------------
# 2. COMPLETE FILE INVENTORY
# ------------------------------------------------

Write-Host "`n[2/12] FILE INVENTORY" -ForegroundColor Cyan

$AllFiles = @(
    Get-ChildItem -LiteralPath $Root -File -Recurse -Force `
        -ErrorAction SilentlyContinue
)

$FileRows = foreach ($File in $AllFiles) {
    $Relative = $File.FullName.Substring($Root.Length).TrimStart('\')

    [PSCustomObject]@{
        Path = $Relative
        Name = $File.Name
        Extension = $File.Extension
        SizeBytes = $File.Length
        SizeKB = [math]::Round($File.Length / 1KB, 2)
        LastModified = $File.LastWriteTime
        IsEmpty = ($File.Length -eq 0)
        Hidden = [bool]($File.Attributes -band [IO.FileAttributes]::Hidden)
    }
}

$FileRows |
    Export-Csv (Join-Path $AuditDir "all-files.csv") -NoTypeInformation

Add-Check "Files" "File inventory" "PASS" `
    "$($AllFiles.Count) files inventoried"

# ------------------------------------------------
# 3. FILE COUNTS AND FOLDER SUMMARY
# ------------------------------------------------

Write-Host "`n[3/12] FOLDER SUMMARY" -ForegroundColor Cyan

$FolderSummary = foreach ($Dir in @($Root) + @($AllDirectories.FullName)) {
    $FolderFiles = @(
        $AllFiles | Where-Object {
            (Split-Path $_.FullName -Parent) -eq $Dir
        }
    )

    [PSCustomObject]@{
        Folder = if ($Dir -eq $Root) { "." } else {
            $Dir.Substring($Root.Length).TrimStart('\')
        }
        FileCount = $FolderFiles.Count
        TotalBytes = ($FolderFiles | Measure-Object Length -Sum).Sum
        EmptyFiles = @($FolderFiles | Where-Object Length -eq 0).Count
    }
}

$FolderSummary |
    Export-Csv (Join-Path $AuditDir "folder-summary.csv") -NoTypeInformation

Add-Check "Folders" "Folder summary" "PASS" `
    "$($FolderSummary.Count) folder summaries created"

# ------------------------------------------------
# 4. EMPTY FILES
# ------------------------------------------------

Write-Host "`n[4/12] EMPTY FILE CHECK" -ForegroundColor Cyan

$EmptyFiles = @($AllFiles | Where-Object Length -eq 0)

$EmptyFiles |
    ForEach-Object {
        [PSCustomObject]@{
            Path = $_.FullName.Substring($Root.Length).TrimStart('\')
            LastModified = $_.LastWriteTime
        }
    } |
    Export-Csv (Join-Path $AuditDir "empty-files.csv") -NoTypeInformation

if ($EmptyFiles.Count -gt 0) {
    Add-Check "Files" "Empty files" "WARN" "$($EmptyFiles.Count) empty files found"
    $Warnings.Add("Review empty files. Some may be intentional placeholders.")
}
else {
    Add-Check "Files" "Empty files" "PASS" "No empty files found"
}

# ------------------------------------------------
# 5. DUPLICATE FILE HASH AUDIT
# ------------------------------------------------

Write-Host "`n[5/12] SHA256 DUPLICATE CHECK" -ForegroundColor Cyan

# Skip dependencies, recordings, generated reports and audit outputs.
# They remain in the complete inventory above.
$HashExcluded = @(
    "node_modules", ".git", ".auth", "backups",
    "playwright-report", "test-results", "qa-audit",
    "coverage", "dist"
)

$HashCandidates = @(
    $AllFiles | Where-Object {
        $Relative = $_.FullName.Substring($Root.Length).TrimStart('\')
        $Parts = $Relative -split '\\'

        -not ($Parts | Where-Object { $HashExcluded -contains $_ }) -and
        $_.Name -notmatch '^\.env'
    }
)

$HashRows = [System.Collections.Generic.List[object]]::new()
$SkippedHashes = [System.Collections.Generic.List[object]]::new()

foreach ($File in $HashCandidates) {
    try {
        $Hash = Get-FileHash -LiteralPath $File.FullName `
            -Algorithm SHA256 -ErrorAction Stop

        $HashRows.Add([PSCustomObject]@{
            SHA256 = $Hash.Hash
            Path = $File.FullName.Substring($Root.Length).TrimStart('\')
            SizeBytes = $File.Length
        })
    }
    catch {
        $SkippedHashes.Add([PSCustomObject]@{
            Path = $File.FullName.Substring($Root.Length).TrimStart('\')
            Reason = $_.Exception.Message
        })
    }
}

$HashGroups = @(
    $HashRows | Group-Object SHA256 |
    Where-Object { $_.Count -gt 1 }
)

$DuplicateRows = foreach ($Group in $HashGroups) {
    foreach ($Item in $Group.Group) {
        [PSCustomObject]@{
            SHA256 = $Group.Name
            Count = $Group.Count
            Path = $Item.Path
        }
    }
}

$DuplicateRows |
    Export-Csv (Join-Path $AuditDir "duplicate-files.csv") -NoTypeInformation

$SkippedHashes |
    Export-Csv (Join-Path $AuditDir "hash-skipped-files.csv") -NoTypeInformation

if ($HashGroups.Count -gt 0) {
    Add-Check "Duplicates" "Identical file groups" "WARN" `
        "$($HashGroups.Count) groups; no files deleted"
    $Warnings.Add("Review duplicate-files.csv before deciding whether files can be consolidated.")
}
else {
    Add-Check "Duplicates" "Identical file groups" "PASS" "No duplicates in hashed files"
}

Add-Check "Duplicates" "Hashing skipped files" `
    $(if ($SkippedHashes.Count -gt 0) { "WARN" } else { "PASS" }) `
    "$($SkippedHashes.Count) files could not be hashed"

# ------------------------------------------------
# 6. SECRET FILE PROTECTION AUDIT
# ------------------------------------------------

Write-Host "`n[6/12] SECRET AND AUTH FILE CHECK" -ForegroundColor Cyan

$SensitiveNames = @(
    ".env", ".env.local", ".env.production",
    ".auth", "storageState.json"
)

$SensitiveFiles = @(
    $AllFiles | Where-Object {
        $_.Name -in $SensitiveNames -or
        $_.FullName -match '\\\.auth\\'
    }
)

$SensitiveRows = foreach ($File in $SensitiveFiles) {
    [PSCustomObject]@{
        Path = $File.FullName.Substring($Root.Length).TrimStart('\')
        SizeBytes = $File.Length
        Name = $File.Name
    }
}

$SensitiveRows |
    Export-Csv (Join-Path $AuditDir "sensitive-file-inventory.csv") -NoTypeInformation

# Never read or print secrets.
if (Test-Path ".\.gitignore") {
    $GitIgnore = Get-Content ".\.gitignore" -Raw

    foreach ($Pattern in @(".env", ".auth", "test-results", "playwright-report")) {
        if ($GitIgnore -match [regex]::Escape($Pattern)) {
            Add-Check "Security" "Git ignore: $Pattern" "PASS" "Pattern found"
        }
        else {
            Add-Check "Security" "Git ignore: $Pattern" "WARN" "Pattern not detected"
            $Warnings.Add("Check whether $Pattern should be excluded from version control.")
        }
    }
}
else {
    Add-Check "Security" ".gitignore" "WARN" "File missing"
}

Add-Check "Security" "Sensitive file inventory" "PASS" `
    "$($SensitiveFiles.Count) sensitive files listed without reading their contents"

# ------------------------------------------------
# 7. PACKAGE JSON AND NPM SCRIPTS
# ------------------------------------------------

Write-Host "`n[7/12] PACKAGE AND DEPENDENCY CONFIGURATION" -ForegroundColor Cyan

$Package = $null

try {
    $Package = Get-Content ".\package.json" -Raw | ConvertFrom-Json

    $Package.scripts |
        ConvertTo-Json -Depth 8 |
        Set-Content (Join-Path $AuditDir "npm-scripts.json") -Encoding UTF8

    Add-Check "Configuration" "package.json" "PASS" "Valid JSON"

    if (Test-Path ".\package-lock.json") {
        Add-Check "Configuration" "package-lock.json" "PASS" "Found"
    }
    else {
        Add-Check "Configuration" "package-lock.json" "WARN" "Missing"
    }
}
catch {
    Add-Check "Configuration" "package.json" "FAIL" $_.Exception.Message
    $Errors.Add("package.json could not be parsed.")
}

# ------------------------------------------------
# 8. PLAYWRIGHT CONFIGURATION AUDIT
# ------------------------------------------------

Write-Host "`n[8/12] PLAYWRIGHT CONFIGURATION" -ForegroundColor Cyan

if (Test-Path ".\playwright.config.ts") {
    $ConfigLines = Get-Content ".\playwright.config.ts"

    $ConfigLines |
        Set-Content (Join-Path $AuditDir "playwright-config-copy.txt") -Encoding UTF8

    $ReporterLines = @(
        Select-String -Path ".\playwright.config.ts" `
            -Pattern '^\s*reporter\s*:'
    )

    $ReporterRows = foreach ($Line in $ReporterLines) {
        [PSCustomObject]@{
            LineNumber = $Line.LineNumber
            Content = $Line.Line.Trim()
        }
    }

    $ReporterRows |
        Export-Csv (Join-Path $AuditDir "reporter-properties.csv") -NoTypeInformation

    if ($ReporterLines.Count -gt 1) {
        Add-Check "Playwright" "Reporter properties" "FAIL" `
            "$($ReporterLines.Count) reporter declarations found. Inspect config."
        $Errors.Add("Multiple reporter declarations detected in playwright.config.ts.")
    }
    else {
        Add-Check "Playwright" "Reporter properties" "PASS" `
            "$($ReporterLines.Count) reporter declaration(s) detected"
    }

    foreach ($Setting in @("video", "screenshot", "trace", "projects", "testDir")) {
        if ($ConfigLines -match $Setting) {
            Add-Check "Playwright" "Config keyword: $Setting" "PASS" "Detected"
        }
        else {
            Add-Check "Playwright" "Config keyword: $Setting" "WARN" "Not detected"
        }
    }
}
else {
    Add-Check "Playwright" "Configuration" "FAIL" "playwright.config.ts missing"
    $Errors.Add("Playwright configuration is missing.")
}

# ------------------------------------------------
# 9. TEST FILE INVENTORY
# ------------------------------------------------

Write-Host "`n[9/12] TEST FILE AUDIT" -ForegroundColor Cyan

$TestFiles = @(
    $AllFiles | Where-Object {
        $_.FullName -match '\\tests\\' -and
        $_.Extension -in @(".ts", ".js", ".mjs", ".cjs")
    }
)

$TestRows = foreach ($File in $TestFiles) {
    [PSCustomObject]@{
        Path = $File.FullName.Substring($Root.Length).TrimStart('\')
        SizeBytes = $File.Length
        LastModified = $File.LastWriteTime
    }
}

$TestRows |
    Export-Csv (Join-Path $AuditDir "test-file-inventory.csv") -NoTypeInformation

Add-Check "Tests" "Test source inventory" "PASS" `
    "$($TestFiles.Count) test source files found"

# ------------------------------------------------
# 10. PLAYWRIGHT EVIDENCE INVENTORY
# ------------------------------------------------

Write-Host "`n[10/12] TEST EVIDENCE AUDIT" -ForegroundColor Cyan

$EvidenceFiles = @()

if (Test-Path $ResultsDir) {
    $EvidenceFiles = @(
        Get-ChildItem $ResultsDir -Recurse -File -Force `
            -ErrorAction SilentlyContinue
    )
}

$EvidenceSummary = [PSCustomObject]@{
    TotalFiles = $EvidenceFiles.Count
    Screenshots = @($EvidenceFiles | Where-Object {
        $_.Extension -in @(".png", ".jpg", ".jpeg")
    }).Count
    Videos = @($EvidenceFiles | Where-Object {
        $_.Extension -in @(".webm", ".mp4")
    }).Count
    TraceArchives = @($EvidenceFiles | Where-Object {
        $_.Extension -eq ".zip"
    }).Count
    OtherFiles = @($EvidenceFiles | Where-Object {
        $_.Extension -notin @(".png", ".jpg", ".jpeg", ".webm", ".mp4", ".zip")
    }).Count
}

$EvidenceSummary |
    ConvertTo-Json |
    Set-Content (Join-Path $AuditDir "evidence-summary.json") -Encoding UTF8

Add-Check "Evidence" "Test-results inventory" "PASS" `
    "$($EvidenceSummary.TotalFiles) files inventoried"

if (Test-Path $ReportDir) {
    $ReportFiles = @(
        Get-ChildItem $ReportDir -Recurse -File -ErrorAction SilentlyContinue
    )

    Add-Check "Evidence" "HTML report folder" "PASS" `
        "$($ReportFiles.Count) files found"
}
else {
    Add-Check "Evidence" "HTML report folder" "WARN" "Not created yet"
}

# ------------------------------------------------
# 11. TYPESCRIPT CHECK
# ------------------------------------------------

Write-Host "`n[11/12] TYPESCRIPT CHECK" -ForegroundColor Cyan

$TypeExit = $null

if ($Package -and $Package.scripts -and $Package.scripts.check) {
    npm run check
    $TypeExit = $LASTEXITCODE

    if ($TypeExit -eq 0) {
        Add-Check "TypeScript" "Compilation" "PASS" "No TypeScript errors"
    }
    else {
        Add-Check "TypeScript" "Compilation" "FAIL" "Exit code $TypeExit"
        $Errors.Add("TypeScript compilation failed.")
    }
}
else {
    Add-Check "TypeScript" "Compilation" "WARN" "No check script found"
}

# ------------------------------------------------
# 12. OPTIONAL FULL PLAYWRIGHT TEST RUN
# ------------------------------------------------

$TestExit = $null

if ($RunTests -and -not $AuditOnly) {
    Write-Host "`n[12/12] FULL PLAYWRIGHT TEST RUN" -ForegroundColor Cyan

    if ($TypeExit -ne 0 -and $null -ne $TypeExit) {
        Add-Check "Playwright" "Test execution" "WARN" `
            "Not started because TypeScript check failed"
        $Warnings.Add("Fix TypeScript errors before running Playwright tests.")
    }
    elseif ($Errors.Count -gt 0) {
        Add-Check "Playwright" "Test execution" "WARN" `
            "Not started because configuration or project errors exist"
    }
    else {
        Write-Host "Review UAT write operations before test execution." -ForegroundColor Yellow

        npx playwright test --reporter=list,html
        $TestExit = $LASTEXITCODE

        if ($TestExit -eq 0) {
            Add-Check "Playwright" "Test execution" "PASS" "All executed tests passed"
        }
        else {
            Add-Check "Playwright" "Test execution" "FAIL" "Exit code $TestExit"
            $Errors.Add("Some Playwright tests failed.")
        }
    }
}
else {
    Add-Check "Playwright" "Test execution" "WARN" `
        "Audit only. Use -RunTests after reviewing UAT side effects."
}

# ------------------------------------------------
# FINAL REPORTS
# ------------------------------------------------

Write-Host "`nGENERATING FINAL AUDIT REPORTS..." -ForegroundColor Cyan

$Summary = [PSCustomObject]@{
    Project = $Root
    Completed = (Get-Date).ToString("o")
    FolderCount = $AllDirectories.Count
    FileCount = $AllFiles.Count
    TestSourceFiles = $TestFiles.Count
    EmptyFiles = $EmptyFiles.Count
    HashedFiles = $HashRows.Count
    DuplicateGroups = $HashGroups.Count
    HashSkippedFiles = $SkippedHashes.Count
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
    "# POSAPT RETAIL ADMIN - MASTER PROJECT AUDIT",
    "",
    "Date: $(Get-Date)",
    "Project: $Root",
    "",
    "## Inventory",
    "- Folders: $($AllDirectories.Count)",
    "- Files: $($AllFiles.Count)",
    "- Test files: $($TestFiles.Count)",
    "- Empty files: $($EmptyFiles.Count)",
    "- Files hashed: $($HashRows.Count)",
    "- Duplicate groups: $($HashGroups.Count)",
    "- Hashing skipped: $($SkippedHashes.Count)",
    "",
    "## QA checks",
    "",
    "| Area | Status | Check | Details |",
    "|---|---|---|---|"
)

foreach ($Check in $Checks) {
    $Details = $Check.Details -replace '\|', '/'
    $Markdown += "| $($Check.Area) | $($Check.Status) | $($Check.Name) | $Details |"
}

$Markdown += ""
$Markdown += "## Warnings"
foreach ($Warning in $Warnings) {
    $Markdown += "- $Warning"
}

$Markdown += ""
$Markdown += "## Errors"
foreach ($ErrorItem in $Errors) {
    $Markdown += "- $ErrorItem"
}

$Markdown += ""
$Markdown += "## Safety"
$Markdown += "- No project files were deleted or moved."
$Markdown += "- Sensitive file contents were not read."
$Markdown += "- Generated recordings and reports were inventoried separately."
$Markdown += "- Duplicate groups are recommendations for manual review only."

$Markdown |
    Set-Content (Join-Path $AuditDir "master-audit-$Stamp.md") -Encoding UTF8

Write-Host "`n==============================================" -ForegroundColor Cyan
Write-Host " FINAL PROJECT AUDIT SUMMARY" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan

Write-Host "Folders: $($AllDirectories.Count)"
Write-Host "Files: $($AllFiles.Count)"
Write-Host "Test files: $($TestFiles.Count)"
Write-Host "Empty files: $($EmptyFiles.Count)"
Write-Host "Duplicate groups: $($HashGroups.Count)"
Write-Host "Skipped hashes: $($SkippedHashes.Count)"
Write-Host "Audit folder: $AuditDir"

Write-Host "`nReports created:" -ForegroundColor Green
Get-ChildItem $AuditDir -File |
    Select-Object Name, Length |
    Format-Table -AutoSize

if ($OpenReport -and (Test-Path $ReportDir)) {
    npx playwright show-report $ReportDir
}

if ($Errors.Count -gt 0 -or $TypeExit -ne 0 -or $TestExit -ne 0) {
    exit 1
}

exit 0