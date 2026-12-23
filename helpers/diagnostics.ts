import { Page } from '@playwright/test';

export async function collectDiagnostics(page: Page) {
  return page.evaluate(() => ({
    title: document.title,
    url: location.href,
    readyState: document.readyState,
    viewportWidth: innerWidth,
    viewportHeight: innerHeight,
    documentWidth: document.documentElement.scrollWidth,
    documentHeight: document.documentElement.scrollHeight
  }));
}
