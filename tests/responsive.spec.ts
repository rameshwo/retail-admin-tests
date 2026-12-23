import { test, expect } from '@playwright/test';
import fs from 'fs';
import { slug } from './helpers';
import { modules } from './modules.config';

const discovered: string[] = fs.existsSync('modules.json')
  ? JSON.parse(fs.readFileSync('modules.json', 'utf8'))
  : [];

const urls = discovered.length
  ? discovered
  : ['/', ...modules.map(m => m.path)];

for (const url of urls) {
  test.describe(`responsive ${slug(url)}`, () => {
    test('no horizontal overflow, no broken images, readable', async ({ page }) => {
      await page.goto(url);
      await page.waitForLoadState('networkidle');

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );

      expect(overflow, 'page scrolls horizontally').toBeLessThanOrEqual(1);

      const broken = await page.evaluate(() =>
        [...document.images]
          .filter(i => i.complete && i.naturalWidth === 0)
          .map(i => i.src)
      );

      expect(broken, `broken images: ${broken.join(', ')}`).toHaveLength(0);

      const tiny = await page.evaluate(() =>
        [...document.querySelectorAll('button, a, input, select')]
          .filter(e => {
            const r = e.getBoundingClientRect();
            return r.width > 0 && r.height > 0 &&
              (r.height < 24 || r.width < 24);
          }).length
      );

      test.info().annotations.push({
        type: 'small-tap-targets',
        description: String(tiny)
      });
    });

    test('visual snapshot', async ({ page }) => {
      await page.goto(url);
      await page.waitForLoadState('networkidle');

      await expect(page).toHaveScreenshot(`${slug(url)}.png`, {
        fullPage: true,
        maxDiffPixelRatio: 0.03,
        animations: 'disabled'
      });
    });
  });
}

test('mobile/tablet navigation menu opens', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');

  await page.goto('/');

  const toggle = page.getByRole('button', {
    name: /menu|toggle|navigation|open/i
  }).first();

  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(page.locator('nav a, aside a').first()).toBeVisible();
});
