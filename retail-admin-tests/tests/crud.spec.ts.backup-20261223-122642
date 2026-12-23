import { test, expect } from '@playwright/test';
import { modules } from './modules.config';

// Read-only module navigation smoke tests.
// No create, update, delete, posting, or other data mutations.

for (const module of modules) {
  test(`${module.name} module opens`, async ({ page }) => {
    await page.goto(module.path);

    await expect(page.locator('body')).toBeVisible();
  });
}
