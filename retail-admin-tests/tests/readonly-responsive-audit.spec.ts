import { test, expect } from '@playwright/test';
import { modules } from './modules.config';

// Include Migration if it is not already in modules.config.
const responsiveModules = [...modules];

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

    // Block non-read-only browser HTTP requests.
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

    // Do not attempt login if the saved session has expired.
    expect(
      page.url(),
      `${module.name}: authentication required; no login attempted`
    ).not.toMatch(/\/login(?:[/?#]|$)/i);

    await expect(page.locator('body')).toBeVisible();

    await page.waitForTimeout(1200);

    // Allow visible images to finish decoding where possible.
    await page.locator('img:visible').evaluateAll(async images => {
      await Promise.all(
        images.map(image =>
          (image as HTMLImageElement)
            .decode()
            .catch(() => undefined)
        )
      );
    });

    // Measure layout and image loading in the current viewport.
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

    // No horizontal page overflow.
    expect(
      layout.horizontalOverflow,
      `${module.name}: horizontal overflow`
    ).toBeLessThanOrEqual(1);

    // Fail only for broken images visible in the current viewport.
    expect(
      layout.brokenImages,
      `${module.name}: visible broken or unloaded images`
    ).toEqual([]);

    // Capture the current viewport.
    await page.screenshot({
      path: testInfo.outputPath('responsive.png'),
      fullPage: false,
      animations: 'disabled',
      timeout: 20000
    });

    // Any attempted non-read-only HTTP request is a test failure.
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
