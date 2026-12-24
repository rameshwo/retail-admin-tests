import { test, expect } from '@playwright/test';
import { modules } from './modules.config';

for (const module of modules) {
  test(`${module.name}: guarded read-only audit`, async ({
    page,
    context
  }, testInfo) => {
    const pageErrors: string[] = [];
    const blockedWrites: string[] = [];

    // Block all browser HTTP methods that could change server state.
    await context.route('**/*', async route => {
      const request = route.request();
      const method = request.method().toUpperCase();

      if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
        blockedWrites.push(`${method} ${request.url()}`);
        await route.abort('blockedbyclient');
        return;
      }

      await route.continue();
    });

    page.on('pageerror', error => {
      pageErrors.push(error.message);
    });

    page.on('console', message => {
      if (message.type() === 'error') {
        pageErrors.push(`Console: ${message.text()}`);
      }
    });

    page.on('response', response => {
      if (response.status() >= 500) {
        pageErrors.push(
          `HTTP ${response.status()} ${response.url()}`
        );
      }
    });

    await page.goto(module.path, {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });

    // Do not log in if the saved session has expired.
    expect(
      page.url(),
      `${module.name}: authentication blocked; no login attempted`
    ).not.toMatch(/\/login(?:[/?#]|$)/i);

    await expect(page.locator('body')).toBeVisible();

    await expect(page.locator('body')).not.toContainText(
      /404\s*[-:]?\s*not found|page not found|something went wrong/i
    );

    await expect(
      page.locator('main, [role=main], h1, h2').first()
    ).toBeVisible();

    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - window.innerWidth
    );

    expect(
      overflow,
      `${module.name}: horizontal overflow`
    ).toBeLessThanOrEqual(1);

    // Capture a viewport screenshot for this module.
    await page.screenshot({
      path: testInfo.outputPath('module.png'),
      fullPage: false,
      animations: 'disabled',
      timeout: 15000
    });

    // Any attempted write is blocked and reported as a failure.
    expect(
      blockedWrites,
      `${module.name}: blocked non-read-only requests`
    ).toEqual([]);

    expect(
      pageErrors,
      `${module.name}: browser errors`
    ).toEqual([]);
  });
}
