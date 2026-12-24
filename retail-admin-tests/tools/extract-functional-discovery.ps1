$ErrorActionPreference = 'Stop'

$targets = @('Products', 'Suppliers', 'Customers')

$roots = @(
    '.\test-results\field-validation-run',
    '.\test-results\action-audit-run'
)

$collected = @()

foreach ($root in $roots) {

    if (-not (Test-Path $root)) {
        Write-Warning "Missing folder: $root"
        continue
    }

    $files = Get-ChildItem $root -Recurse -Filter '*.json' -File

    foreach ($file in $files) {

        try {
            $data = Get-Content $file.FullName -Raw |
                ConvertFrom-Json

            if ($targets -contains [string]$data.module) {

                $collected += [PSCustomObject]@{
                    Module = $data.module
                    Source = Split-Path $root -Leaf
                    File   = $file.Name
                    Data   = $data
                }
            }
        }
        catch {
            Write-Warning "Could not read $($file.FullName)"
        }
    }
}

if ($collected.Count -eq 0) {
    throw 'No matching inventory JSON files found.'
}

$output = '.\test-results\functional-discovery-input.json'

$collected |
    ConvertTo-Json -Depth 20 |
    Set-Content -Path $output -Encoding UTF8

Write-Host "`nDISCOVERY FILE CREATED" -ForegroundColor Green
Write-Host (Resolve-Path $output)

foreach ($item in $collected) {

    Write-Host "`n=== $($item.Module) | $($item.Source) ===" -ForegroundColor Cyan

    if ($item.Data.fields) {
        Write-Host 'FIELDS:'
        $item.Data.fields | ConvertTo-Json -Depth 10
    }

    if ($item.Data.actions) {
        Write-Host 'ACTIONS:'
        $item.Data.actions | ConvertTo-Json -Depth 10
    }
}
