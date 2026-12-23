# POSAPT Retail Admin - Consolidated Playwright QA

# Run from: D:\retail-admin-tests\retail-admin-tests

# Default mode is read-only. Product lifecycle is separately gated.

param(
[switch]$RunProductLifecycle
)

$ErrorActionPreference = "Stop"
$ProjectRoot = "D:\retail-admin-tests\retail-admin-tests"
Set-Location $ProjectRoot

Write-Host "\`n========================================" -ForegroundColor Cyan
Write-Host " POSAPT FINAL QA FRAMEWORK" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# --------------------------------------------------

# 1. Create isolated Clock API tests

# --------------------------------------------------

$ClockTest = @'
import { test, expect } from '@playwright/test';

test.describe('Playwright Clock API', () => {
test('uses a fixed date', async ({ page }) => {
await page.clock.setFixedTime(
new Date('2026-12-17T10:00:00Z')
);

```
await page.setContent(`
  <div data-testid="current-time"></div>
  <script>
    document.querySelector('[data-testid="current-time"]')
      .textContent = new Date().toISOString();
  </script>
`);

await expect(page.getByTestId('current-time'))
  .toHaveText('2026-12-17T10:00:00.000Z');
```

});

test('fast-forwards a timer', async ({ page }) => {
await page.clock.install({
time: new Date('2026-12-17T10:00:00Z')
});

```
await page.setContent(`
  <div data-testid="status">Active</div>
  <script>
    setTimeout(() => {
      document.querySelector('[data-testid="status"]')
        .textContent = 'Expired';
    }, 300000);
  </script>
`);

await page.clock.fastForward('05:00');

await expect(page.getByTestId('status'))
  .toHaveText('Expired');
```

});

test('advances time manually', async ({ page }) => {
await page.clock.install({
time: new Date('2026-12-17T10:00:00Z')
});

```
await page.setContent(`
  <div data-testid="time"></div>
  <script>
    setInterval(() => {
      document.querySelector('[data-testid="time"]')
        .textContent = new Date().toISOString();
    }, 1000);
  </script>
`);

await page.clock.pauseAt(
  new Date('2026-12-17T10:00:00Z')
);

await page.clock.runFor(2000);

await expect(page.getByTestId('time'))
  .toHaveText('2026-12-17T10:00:02.000Z');
```

});
});
'@

New-Item -ItemType Directory -Force -Path "tests" | Out-Null
Set-Content -Path "tests/clock.spec.ts" -Value $ClockTest -Encoding UTF8

Write-Host "[CREATED] tests/clock.spec.ts" -ForegroundColor Green

# --------------------------------------------------

# 2. Create local best-practices tests

# --------------------------------------------------

$BestPracticesTest = @'
import { test, expect } from '@playwright/test';

test.describe('Playwright Best Practices', () => {
test('uses accessible role locators', async ({ page }) => {
await page.setContent(`       <button>Save</button>     `);

```
await expect(
  page.getByRole('button', { name: 'Save' })
).toBeVisible();
```

});

test('uses accessible label locators', async ({ page }) => {
await page.setContent(`       <label for="email">Email</label>       <input id="email" type="email" />     `);

```
await page.getByLabel('Email').fill('qa@example.test');

await expect(page.getByLabel('Email'))
  .toHaveValue('qa@example.test');
```

});

test('uses locator filtering', async ({ page }) => {
await page.setContent(`       <section>         <h2>Products</h2>         <button>Edit</button>       </section>       <section>         <h2>Customers</h2>         <button>Edit</button>       </section>     `);

```
const productSection = page
  .locator('section')
  .filter({ has: page.getByRole('heading', { name: 'Products' }) });

await expect(productSection.getByRole('button', {
  name: 'Edit'
})).toBeVisible();

await expect(productSection.getByRole('button'))
  .toHaveCount(1);
```

});

test('uses auto-retrying web-first assertions', async ({ page }) => {
await page.setContent(`       <div data-testid="status">Ready</div>     `);

```
await expect(page.getByTestId('status'))
  .toHaveText('Ready');
```

});

test('checks enabled and disabled states', async ({ page }) => {
await page.setContent(`       <button>Enabled</button>       <button disabled>Disabled</button>     `);

```
await expect(page.getByRole('button', {
  name: 'Enabled'
})).toBeEnabled();

await expect(page.getByRole('button', {
  name: 'Disabled'
})).toBeDisabled();
```

});

test('checks locator uniqueness', async ({ page }) => {
await page.setContent(`       <button>Submit</button>     `);

```
await expect(page.getByRole('button', {
  name: 'Submit'
})).toHaveCount(1);
```

});
});
'@

Set-Content -Path "tests/best-practices.spec.ts" -Value $BestPracticesTest -Encoding UTF8

Write-Host "[CREATED] tests/best-practices.spec.ts" -ForegroundColor Green

# --------------------------------------------------

# 3. QA stage helper

# --------------------------------------------------

$script\:FailedStages = 0

function Invoke-QAStage {
param(
[string]$Name,
[string]$Command,
[string[]]$Arguments
)

```
Write-Host "`n----------------------------------------" -ForegroundColor Cyan
Write-Host "STAGE: $Name" -ForegroundColor Cyan
Write-Host "----------------------------------------" -ForegroundColor Cyan

try {
    & $Command @Arguments

    if ($LASTEXITCODE -ne 0) {
        Write-Host "[FAIL] $Name" -ForegroundColor Red
        $script:FailedStages++
    }
    else {
        Write-Host "[PASS] $Name" -ForegroundColor Green
    }
}
catch {
    Write-Host "[FAIL] $Name - $_" -ForegroundColor Red
    $script:FailedStages++
}
```

}

function Test-NpmScript {
param([string]$Name)

```
$result = & node -e "const p=require('./package.json'); process.exit(p.scripts && p.scripts['$Name'] ? 0 : 1)"
return ($LASTEXITCODE -eq 0)
```

}

function Invoke-NpmStage {
param([string]$Name)

```
if (Test-NpmScript $Name) {
    Invoke-QAStage -Name $Name -Command "npm" -Arguments @("run", $Name)
}
else {
    Write-Host "[SKIPPED] npm script '$Name' is not defined." -ForegroundColor Yellow
}
```

}

# --------------------------------------------------

# 4. Browser installation and compatibility

# --------------------------------------------------

Invoke-QAStage "Playwright version" "npx" @("playwright", "--version")
Invoke-QAStage "Installed browser inventory" "npx" @("playwright", "install", "--list")

# --------------------------------------------------

# 5. Static validation and test discovery

# --------------------------------------------------

Invoke-NpmStage "check"

Invoke-QAStage "Playwright test discovery" "npx" @("playwright", "test", "--list")

# --------------------------------------------------

# 6. Clock and best-practices tests

# --------------------------------------------------

Invoke-QAStage "Clock tests - Chrome" "npx" @(
"playwright", "test", "tests/clock.spec.ts",
"--project=desktop-chrome", "--no-deps"
)

Invoke-QAStage "Clock tests - WebKit" "npx" @(
"playwright", "test", "tests/clock.spec.ts",
"--project=webkit", "--no-deps"
)

Invoke-QAStage "Best practices - Chrome" "npx" @(
"playwright", "test", "tests/best-practices.spec.ts",
"--project=desktop-chrome", "--no-deps"
)

# --------------------------------------------------

# 7. POSAPT Chrome and read-only API/UI QA

# --------------------------------------------------

Invoke-NpmStage "qa\:chrome"

# --------------------------------------------------

# 8. Accessibility

# --------------------------------------------------

Invoke-NpmStage "test\:a11y"

# --------------------------------------------------

# 9. Responsive testing

# --------------------------------------------------

Invoke-NpmStage "test\:mobile"
Invoke-NpmStage "test\:tablet"

# --------------------------------------------------

# 10. Product lifecycle - explicit opt-in only

# --------------------------------------------------

if ($RunProductLifecycle) {
$gatesValid =
$env\:ALLOW_PRODUCT_MUTATIONS -eq "true" -and
$env\:RUN_PRODUCT_LIFECYCLE -eq "true" -and
![string]\::IsNullOrWhiteSpace($env\:PRODUCT_COLLECTION_PATH) -and
![string]\::IsNullOrWhiteSpace($env\:PRODUCT_ITEM_PATH) -and
![string]\::IsNullOrWhiteSpace($env\:PRODUCT_ID_PATH) -and
(Test-Path "config/product-create.payload.json") -and
(Test-Path "config/product-update.payload.json")

```
if ($gatesValid -and (Test-NpmScript "test:product-lifecycle")) {
    Invoke-NpmStage "test:product-lifecycle"
}
else {
    Write-Host "[BLOCKED] Product lifecycle gates, payloads, or dedicated test script are missing." -ForegroundColor Yellow
}
```

}
else {
Write-Host "[SKIPPED] Product lifecycle tests. Read-only mode remains active." -ForegroundColor Yellow
}

# --------------------------------------------------

# 11. Final result

# --------------------------------------------------

Write-Host "\`n========================================" -ForegroundColor Cyan
Write-Host " FINAL QA SUMMARY" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

if ($script\:FailedStages -eq 0) {
Write-Host "No executed stage reported a failure." -ForegroundColor Green
Write-Host "Review skipped and blocked stages separately."
}
else {
Write-Host "Failed stages: $script\:FailedStages" -ForegroundColor Red
Write-Host "Review the test output and Playwright report."
}

Write-Host "`nHTML report: playwright-report\index.html"
Write-Host "Test artifacts: test-results\"
Write-Host "========================================`n"

if ($script\:FailedStages -gt 0) {
exit 1
}
