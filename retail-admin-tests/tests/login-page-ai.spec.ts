import { test, expect } from '@playwright/test';

test.use({
  storageState: { cookies: [], origins: [] }
});

test('AI QA - discover POSAPT login page', async ({ page }) => {
  const errors: string[] = [];
  const failedResponses: string[] = [];

  page.on('pageerror', error => {
    errors.push(error.message);
  });

  page.on('response', response => {
    if (response.status() >= 400) {
      failedResponses.push(
        `${response.status()} ${response.url()}`
      );
    }
  });

  console.log('[AI QA] Opening POSAPT login');

  await page.goto('https://uatretailadmin.posapt.au/login', {
    waitUntil: 'domcontentloaded'
  });

  await expect(page).toHaveURL(/\/login/);

  const inventory = await page.locator(
    'input, button, select, textarea, a, [role="button"]'
  ).evaluateAll(elements =>
    elements.map(element => ({
      tag: element.tagName,
      text: element.textContent?.trim(),
      type: element.getAttribute('type'),
      name: element.getAttribute('name'),
      ariaLabel: element.getAttribute('aria-label'),
      placeholder: element.getAttribute('placeholder'),
      visible: element.getClientRects().length > 0
    }))
  );

  await page.screenshot({
    path: 'test-results/posapt-login-discovery.png',
    fullPage: true
  });

  console.log('[AI QA DISCOVERY]',
    JSON.stringify(inventory, null, 2));

  console.log('[JAVASCRIPT ERRORS]',
    JSON.stringify(errors, null, 2));

  console.log('[FAILED HTTP RESPONSES]',
    JSON.stringify(failedResponses, null, 2));

  expect(inventory.length).toBeGreaterThan(0);
});
