import { test, expect } from '@playwright/test';
import { modules } from './modules.config';

const responsiveModules: Array<{ name: string; path: string }> =
  modules.map(module => ({
    name: module.name,
    path: module.path
  }));

if (!responsiveModules.some(module =>
  module.path.replace(/\/+$/, '') === '/migration'
)) {
  responsiveModules.push({
    name: 'Migration',
    path: '/migration'
  });
}

for (const module of responsiveModules) {
  test(`${module.name}: responsive read-only audit`, async ({
    page,
    context
  }, testInfo) => {
    const blockedWrites: string[] = [];
    const pageErrors: string[] = [];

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

    await page.goto(module.path, {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });

    expect(
      page.url(),
      `${module.name}: authentication required; no login attempted`
    ).not.toMatch(/\/login(?:[/?#]|$)/i);

    await expect(page.locator('body')).toBeVisible();
    await page.waitForTimeout(1200);

    await page.locator('img:visible').evaluateAll(async images => {
      await Promise.all(
        images.map(image =>
          (image as HTMLImageElement)
            .decode()
            .catch(() => undefined)
        )
      );
    });

    const layout = await page.evaluate(() => {
      const images = Array.from(document.images);

      const visibleBrokenImages = images.filter(image => {
        const rect = image.getBoundingClientRect();

        const visible =
          rect.width > 0 &&
          rect.height > 0 &&
          rect.bottom > 0 &&
          rect.right > 0 &&
          rect.top < window.innerHeight &&
          rect.left < window.innerWidth;

        return visible &&
          image.complete &&
          image.naturalWidth === 0;
      }).map(image => image.src);

      const smallTapTargets = Array.from(
        document.querySelectorAll(
          'button, a, input, select, textarea'
        )
      ).filter(element => {
        const rect = element.getBoundingClientRect();

        return rect.width > 0 &&
          rect.height > 0 &&
          (rect.width < 40 || rect.height < 40);
      }).length;

      return {
        viewportWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        documentHeight: document.documentElement.scrollHeight,
        horizontalOverflow:
          document.documentElement.scrollWidth - window.innerWidth,
        brokenImages: visibleBrokenImages,
        smallTapTargets
      };
    });

    console.log(
      `[RESPONSIVE AUDIT] ${module.name}: ${JSON.stringify(layout)}`
    );

    expect(
      layout.horizontalOverflow,
      `${module.name}: horizontal overflow`
    ).toBeLessThanOrEqual(1);

    expect(
      layout.brokenImages,
      `${module.name}: visible broken or unloaded images`
    ).toEqual([]);

    await page.screenshot({
      path: testInfo.outputPath('responsive.png'),
      fullPage: false,
      animations: 'disabled',
      timeout: 20000
    });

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
