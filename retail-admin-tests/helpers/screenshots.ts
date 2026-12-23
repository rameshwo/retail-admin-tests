import { Page } from '@playwright/test';

export async function capturePage(
  page: Page,
  name: string
): Promise<void> {
  await page.screenshot({
    path: `test-results/evidence/${name}.png`,
    fullPage: true
  });
}
