import { test, expect } from '@playwright/test';
import fs from 'fs';

test('discover every menu page and smoke-test it', async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  const origin = new URL(page.url()).origin;
  const links = await page.locator('nav a[href], aside a[href], [class*=sidebar] a[href], [class*=menu] a[href]').evaluateAll(
    els => [...new Set(els.map(e => (e as HTMLAnchorElement).href))]
  );
  const urls = links.filter(l => l.startsWith(origin) && !l.endsWith('#') && !/logout/i.test(l));
  fs.writeFileSync('modules.json', JSON.stringify(urls, null, 2));
  console.log(`Discovered ${urls.length} pages -> modules.json`);

  const problems: string[] = [];
  page.on('pageerror', e => problems.push(`JS error: ${e.message}`));
  page.on('response', r => { if (r.status() >= 500) problems.push(`${r.status()} ${r.url()}`); });

  for (const url of urls) {
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    const body = (await page.locator('body').innerText()).slice(0, 2000);
    if (/\b404\b|page not found|something went wrong|internal server error/i.test(body)) problems.push(`Error page: ${url}`);
  }
  expect(problems, problems.join('\n')).toHaveLength(0);
});
