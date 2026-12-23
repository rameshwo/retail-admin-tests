import { test, expect } from '@playwright/test';

test('Open and debug live POSAPT UAT in Google Chrome', async ({ page }) => {
  // Open the live UAT application.
  await page.goto('https://uatretailadmin.posapt.au/', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });

  console.log('\n========== POSAPT UAT DEBUG ==========');
  console.log('URL:', page.url());
  console.log('Title:', await page.title());

  // Verify that authentication succeeded.
  await expect(page).not.toHaveURL(/\/login(?:[/?#]|$)/i, {
    timeout: 30000,
  });

  // Verify the dashboard is visible.
  await expect(
    page.getByRole('heading', { name: 'Business overview' })
  ).toBeVisible({ timeout: 30000 });

  // Capture dashboard screenshot.
  await page.screenshot({
    path: 'test-results/uat-debug-home.png',
    fullPage: true,
  });

  // Inspect dashboard elements.
  console.log('Headings:', await page.locator('h1, h2').allTextContents());
  console.log('Navigation links:', await page.locator('a:visible').allTextContents());
  console.log('Buttons:', await page.getByRole('button').allTextContents());

  console.log('POSAPT UAT dashboard loaded successfully.');
  console.log('Read-only debugging mode enabled.');

  // No page.pause(): this spec must remain safe for unattended CI runs.
});
