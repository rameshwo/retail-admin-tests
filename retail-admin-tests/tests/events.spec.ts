
import { test, expect } from '@playwright/test';

test.describe('Playwright Events', () => {
  test('waits for a network request', async ({ page }) => {
    await page.route('**/qa-event.json', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'ok' })
      })
    );

    const requestPromise = page.waitForRequest('**/qa-event.json');

    await page.goto('about:blank');
    await page.evaluate(async () => {
      await fetch('https://qa.test/qa-event.json');
    });

    const request = await requestPromise;

    expect(request.url()).toContain('qa-event.json');
    expect(request.method()).toBe('GET');
  });

  test('waits for a completed network request', async ({ page }) => {
    await page.route('**/qa-complete.json', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: '{"result":"completed"}'
      })
    );

    const responsePromise = page.waitForResponse('**/qa-complete.json');

    await page.goto('about:blank');
    await page.evaluate(() => fetch('https://qa.test/qa-complete.json'));

    const response = await responsePromise;

    expect(response.status()).toBe(200);
  });

  test('listens for request events', async ({ page }) => {
    const requests: string[] = [];

    const listener = (request: import('@playwright/test').Request) => {
      requests.push(request.url());
    };

    await page.route('**/qa-listener.json', route =>
      route.fulfill({ status: 200, body: '{"ok":true}' })
    );

    page.on('request', listener);

    await page.goto('about:blank');
    await page.evaluate(() => fetch('https://qa.test/qa-listener.json'));

    page.off('request', listener);

    expect(requests.some(url => url.includes('qa-listener.json'))).toBe(true);
  });

  test('removes event listener', async ({ page }) => {
    let eventCount = 0;

    const listener = () => {
      eventCount++;
    };

    page.on('request', listener);
    page.off('request', listener);

    await page.goto('about:blank');

    expect(eventCount).toBe(0);
  });

  test('captures popup window', async ({ page }) => {
    await page.setContent(`
      <button onclick="window.open('about:blank', '_blank')">
        Open popup
      </button>
    `);

    const popupPromise = page.waitForEvent('popup');

    await page.getByRole('button', { name: 'Open popup' }).click();

    const popup = await popupPromise;

    await expect(popup).toHaveURL('about:blank');
    await popup.close();
  });

  test('handles one-time dialog listener', async ({ page }) => {
    await page.setContent(`
      <button onclick="prompt('Enter a number')">Open prompt</button>
    `);

    let dialogCount = 0;

    page.once('dialog', async dialog => {
      dialogCount++;
      expect(dialog.type()).toBe('prompt');
      await dialog.accept('2026');
    });

    await page.getByRole('button', { name: 'Open prompt' }).click();

    expect(dialogCount).toBe(1);
  });

  test('captures response event', async ({ page }) => {
    await page.route('**/qa-response.json', route =>
      route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: '{"created":true}'
      })
    );

    const responsePromise = page.waitForResponse(response =>
      response.url().includes('qa-response.json') &&
      response.status() === 201
    );

    await page.goto('about:blank');
    await page.evaluate(() => fetch('https://qa.test/qa-response.json'));

    const response = await responsePromise;

    expect(response.status()).toBe(201);
  });
});
