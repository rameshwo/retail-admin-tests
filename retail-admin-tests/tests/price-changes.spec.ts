import { test, expect } from '@playwright/test';

test.describe('Price changes (read-only)', () => {
  test('route loads without redirecting to login or rendering an application error', async ({ page }) => {
    await page.goto('/price-changes', { waitUntil: 'domcontentloaded' });
    await expect(page).not.toHaveURL(/\/login(?:[/?#]|$)/i);
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/404\s*[-:]?\s*not found|page not found|something went wrong/i);
    await expect(page.locator('main, [role=main], h1, h2').first()).toBeVisible();
  });
});
