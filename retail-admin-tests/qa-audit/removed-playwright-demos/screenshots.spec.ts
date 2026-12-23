import { test, expect } from '@playwright/test';

test.describe('Playwright Screenshots', () => {

  test('capture a standard screenshot', async ({ page }, testInfo) => {
    await page.setContent(`
      <html>
        <head><title>Screenshot Test</title></head>
        <body>
          <h1>Screenshot Test Page</h1>
          <p>Testing standard screenshots.</p>
        </body>
      </html>
    `);

    const path = testInfo.outputPath('standard-screenshot.png');
    await page.screenshot({ path });

    await expect(page.getByRole('heading', {
      name: 'Screenshot Test Page'
    })).toBeVisible();
  });

  test('capture a full page screenshot', async ({ page }, testInfo) => {
    await page.setContent(`
      <html>
        <body>
          <h1>Full Page Screenshot</h1>
          <div style="height:2000px">
            <p>Scrollable content</p>
            <p id="bottom">Bottom of page</p>
          </div>
        </body>
      </html>
    `);

    await page.screenshot({
      path: testInfo.outputPath('full-page-screenshot.png'),
      fullPage: true
    });

    await expect(page.locator('#bottom')).toBeVisible();
  });

  test('capture screenshot into a buffer', async ({ page }) => {
    await page.setContent('<h1>Buffer Screenshot</h1>');

    const buffer = await page.screenshot();

    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);

    expect(
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      )
    ).toBeTruthy();
  });

  test('capture an individual element screenshot', async ({ page }, testInfo) => {
    await page.setContent(`
      <html>
        <body>
          <header>
            <h1>Element Screenshot</h1>
            <p>Header content</p>
          </header>
          <main>Other content</main>
        </body>
      </html>
    `);

    const header = page.locator('header');
    await expect(header).toBeVisible();

    await header.screenshot({
      path: testInfo.outputPath('element-screenshot.png')
    });
  });

  test('capture a clipped screenshot', async ({ page }) => {
    await page.setContent('<h1>Clipped Screenshot</h1>');

    const buffer = await page.screenshot({
      clip: {
        x: 0,
        y: 0,
        width: 400,
        height: 200
      }
    });

    expect(buffer.length).toBeGreaterThan(0);
  });

  test('capture a JPEG screenshot', async ({ page }) => {
    await page.setContent('<h1>JPEG Screenshot</h1>');

    const buffer = await page.screenshot({
      type: 'jpeg',
      quality: 70
    });

    expect(buffer.length).toBeGreaterThan(0);
    expect(buffer[0]).toBe(0xff);
    expect(buffer[1]).toBe(0xd8);
  });
});
