<CodeBlock language="typescript" editable>
import { test, expect } from '@playwright/test';
import fs from 'node:fs';

test('Open and debug live POSAPT UAT in Google Chrome', async ({ page }) => {

// Ensure screenshot directory exists
  fs.mkdirSync('test-results', { recursive: true });

// Open live POSAPT UAT
await page.goto('https://uatretailadmin.posapt.au/', {
waitUntil: 'domcontentloaded',
timeout: 60000
});

  console.log('\n========== POSAPT UAT DEBUG ==========');

console.log('URL:', page.url());
  console.log('Title:', await page.title());

// Verify authentication
  await expect(page).not.toHaveURL(
    /\/login(?:[/?#]|$)/i,
    { timeout: 30000 }
  );

// Verify dashboard
  await expect(
    page.getByRole('heading', {
      name: 'Business overview'
    })
  ).toBeVisible({ timeout: 30000 });

// Capture dashboard screenshot
  await page.screenshot({
    path: 'test-results/uat-debug-home.png',
    fullPage: true
  });

// Inspect visible application elements
  console.log(
    'Headings:',
    await page.locator('h1, h2').allTextContents()
  );

console.log(
    'Navigation:',
    await page.locator('a:visible').allTextContents()
  );

console.log(
    'Buttons:',
    await page.getByRole('button').allTextContents()
  );

console.log('\nPOSAPT UAT dashboard loaded.');
  console.log('Read-only inspection completed.');

});
</CodeBlock>