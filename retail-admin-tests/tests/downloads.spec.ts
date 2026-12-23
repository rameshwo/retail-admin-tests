import { test, expect } from '@playwright/test';

test.describe('POSAPT UAT read-only smoke test', () => {
  test('page loads successfully', async ({ page }) => {
    // Replace this starter URL with the actual module route.
    await page.goto('/');

    await expect(page).not.toHaveURL(/\/login(?:[/?#]|$)/i);
    await expect(page.locator('body')).toBeVisible();
  });
});
