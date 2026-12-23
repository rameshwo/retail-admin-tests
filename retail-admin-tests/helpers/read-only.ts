import { Page } from '@playwright/test';

export async function verifyPageLoaded(page: Page) {
  await page.waitForLoadState('domcontentloaded');

  const url = page.url();

  if (/\/login(?:[/?#]|$)/i.test(url)) {
    throw new Error('Authentication is missing or expired.');
  }
}

export async function getPageDiagnostics(page: Page) {
  return await page.evaluate(() => ({
    title: document.title,
    url: location.href,
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight,
    },
    horizontalOverflow:
      document.documentElement.scrollWidth > window.innerWidth,
    images: Array.from(document.images).map(image => ({
      src: image.currentSrc,
      loaded: image.complete && image.naturalWidth > 0,
    })),
  }));
}
