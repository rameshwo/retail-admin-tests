import { test, expect } from '@playwright/test';
import { modules } from './modules.config';

for (const module of modules) {
  test(`${module.name}: read-only route health`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('response', response => { if (response.status() >= 500) pageErrors.push(`${response.status()} ${response.url()}`); });
    await page.goto(module.path, { waitUntil: 'domcontentloaded' });
    await expect(page).not.toHaveURL(/\/login(?:[/?#]|$)/i);
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/404\s*[-:]?\s*not found|page not found|something went wrong/i);
    await expect(page.locator('main, [role=main], h1, h2').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${module.name} horizontal overflow`).toBeLessThanOrEqual(1);
    expect(pageErrors, pageErrors.join('\n')).toEqual([]);
  });
}
