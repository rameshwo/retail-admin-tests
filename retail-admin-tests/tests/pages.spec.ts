import { test, expect } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';

const BASE_URL = 'https://pages.test';

async function mockDestination(
  context: BrowserContext,
  path: string,
  title: string,
  buttonName: string
) {
  await context.route(`${BASE_URL}${path}`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: `
        <!DOCTYPE html>
        <html lang="en">
          <head><title>${title}</title></head>
          <body>
            <h1>${title}</h1>
            <button onclick="document.querySelector('h1').textContent='Button clicked'">
              ${buttonName}
            </button>
          </body>
        </html>
      `,
    });
  });
}

async function mockHome(context: BrowserContext) {
  await context.route(`${BASE_URL}/home`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: `
        <!DOCTYPE html>
        <html lang="en">
          <head><title>Pages Test Home</title></head>
          <body>
            <h1>Pages Test Home</h1>
            <a href="${BASE_URL}/new-tab" target="_blank">open new tab</a>
            <br />
            <a href="${BASE_URL}/popup" target="_blank">open the popup</a>
          </body>
        </html>
      `,
    });
  });
}

test.describe('Playwright Pages', () => {
  test('Pages - create a new page', async ({ context }) => {
    const newPage = await context.newPage();

    await newPage.goto('about:blank');

    await expect(newPage).toHaveURL('about:blank');

    await newPage.close();
  });

  test('Pages - handle multiple pages', async ({ context }) => {
    const firstPage = await context.newPage();
    const secondPage = await context.newPage();

    await firstPage.goto('about:blank');
    await secondPage.goto('about:blank');

    expect(context.pages()).toHaveLength(2);

    await firstPage.close();
    await secondPage.close();
  });

  test('Pages - handle a new tab opened by a link', async ({ context }) => {
    await mockHome(context);
    await mockDestination(context, '/new-tab', 'New Tab Page', 'Click new tab');

    const page = await context.newPage();
    await page.goto(`${BASE_URL}/home`);

    const newPagePromise = context.waitForEvent('page');
    await page.getByText('open new tab').click();

    const newPage = await newPagePromise;
    await newPage.waitForLoadState('domcontentloaded');

    await expect(newPage).toHaveURL(`${BASE_URL}/new-tab`);
    await expect(newPage).toHaveTitle('New Tab Page');

    await newPage.getByRole('button', { name: 'Click new tab' }).click();
    await expect(newPage.getByRole('heading', { name: 'Button clicked' })).toBeVisible();
  });

  test('Pages - capture pages using the context page event', async ({ context }) => {
    await mockHome(context);
    await mockDestination(context, '/new-tab', 'New Tab Page', 'Click new tab');

    const capturedPages: Page[] = [];
    const handler = (newPage: Page) => capturedPages.push(newPage);

    context.on('page', handler);

    const page = await context.newPage();
    await page.goto(`${BASE_URL}/home`);

    await page.getByText('open new tab').click();

    await expect.poll(() => capturedPages.length).toBe(1);

    const newPage = capturedPages[0];
    await newPage.waitForLoadState('domcontentloaded');

    await expect(newPage).toHaveURL(`${BASE_URL}/new-tab`);
    await expect(newPage).toHaveTitle('New Tab Page');

    context.off('page', handler);
  });

  test('Pages - handle a popup opened by the page', async ({ context }) => {
    await mockHome(context);
    await mockDestination(context, '/popup', 'Popup Window', 'Click popup');

    const page = await context.newPage();
    await page.goto(`${BASE_URL}/home`);

    const popupPromise = page.waitForEvent('popup');
    await page.getByText('open the popup').click();

    const popup = await popupPromise;
    await popup.waitForLoadState('domcontentloaded');

    await expect(popup).toHaveURL(`${BASE_URL}/popup`);
    await expect(popup).toHaveTitle('Popup Window');

    await popup.getByRole('button', { name: 'Click popup' }).click();
    await expect(popup.getByRole('heading', { name: 'Button clicked' })).toBeVisible();
  });
});
