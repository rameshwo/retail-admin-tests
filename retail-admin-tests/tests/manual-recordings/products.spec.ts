import { test, expect } from '@playwright/test';

test.use({
  storageState: '.auth/user.json'
});

test('test', async ({ page }) => {
  await page.goto('https://uatretailadmin.posapt.au/login');
});