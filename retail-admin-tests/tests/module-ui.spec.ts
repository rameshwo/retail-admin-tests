import { test, expect } from '@playwright/test';
import { MODULES } from './modules.registry';
import { ADD_BTN, slug } from './helpers';

for (const m of MODULES) {
  test.describe(`UI module: ${m.label}`, { tag: `@${m.key}` }, () => {
    test('open from sidebar, loads clean, fits the screen', async ({ page, isMobile }) => {
      const errors: string[] = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => { if (r.status() >= 500) errors.push(`${r.status()} ${r.url()}`); });

      await page.goto('/');
      await page.waitForLoadState('networkidle');
      if (isMobile) {
        await page.getByRole('button', { name: /menu|toggle|navigation|open/i }).first().click().catch(() => {});
      }
      const link = page.locator('nav a, aside a, [class*=sidebar] a').filter({ hasText: m.ui }).first();
      test.skip(!(await link.count()), `no sidebar link matching ${m.ui} - user may lack access or label differs`);
      await link.click();
      await page.waitForLoadState('networkidle');

      // Overview intentionally uses the root URL; verify the click did not
      // leave the authenticated app instead of requiring the URL to change.
      await expect(page).not.toHaveURL(/\/login(?:$|\?)/);
      await expect(page.locator('body')).not.toContainText(/404|page not found|something went wrong|access denied/i);
      await expect(page.locator('main, [role=main], table, [role=grid], h1, h2').first()).toBeVisible();

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, 'horizontal scroll').toBeLessThanOrEqual(1);
      expect(errors, errors.join('\n')).toHaveLength(0);

      await expect(page).toHaveScreenshot(`module-${m.key}-${slug(page.url())}.png`, { fullPage: true, maxDiffPixelRatio: 0.03, animations: 'disabled' });
    });

    test('add/create control opens a form (if module has one)', async ({ page, isMobile }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      if (isMobile) await page.getByRole('button', { name: /menu|toggle|navigation|open/i }).first().click().catch(() => {});
      const link = page.locator('nav a, aside a, [class*=sidebar] a').filter({ hasText: m.ui }).first();
      test.skip(!(await link.count()), 'no sidebar link');
      await link.click();
      await page.waitForLoadState('networkidle');
      const add = page.getByRole('button', { name: ADD_BTN }).or(page.getByRole('link', { name: ADD_BTN })).first();
      test.skip(!(await add.count()), 'module has no add button (read-only or different wording)');
      await add.click();
      await expect(page.locator('form, [role=dialog], input, textarea').first()).toBeVisible();
    });
  });
}
