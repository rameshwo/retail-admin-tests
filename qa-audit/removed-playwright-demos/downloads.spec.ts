
import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';

test.describe('Download Testing', () => {
  test('captures and saves a downloaded file', async ({ page }, testInfo) => {
    await page.setContent(`
      <a
        href="data:text/plain;charset=utf-8,POSAPT%20QA%20Download%20Test"
        download="qa-download.txt"
      >
        Download file
      </a>
    `);

    const downloadPromise = page.waitForEvent('download');

    await page.getByRole('link', { name: 'Download file' }).click();

    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('qa-download.txt');

    const filePath = testInfo.outputPath(download.suggestedFilename());

    await download.saveAs(filePath);

    const content = await fs.readFile(filePath, 'utf8');

    expect(content).toBe('POSAPT QA Download Test');
    expect(await download.failure()).toBeNull();
  });

  test('detects download event and suggested filename', async ({ page }) => {
    await page.setContent(`
      <a
        href="data:text/csv;charset=utf-8,product_id%2Cname%0AQA-001%2CTest"
        download="products.csv"
      >
        Export products
      </a>
    `);

    const downloadPromise = page.waitForEvent('download');

    await page.getByRole('link', { name: 'Export products' }).click();

    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('products.csv');
    expect(await download.failure()).toBeNull();
  });

  test('validates downloaded CSV content', async ({ page }, testInfo) => {
    await page.setContent(`
      <a
        href="data:text/csv;charset=utf-8,product_id%2Cname%0AQA-001%2CTest%20Product"
        download="qa-products.csv"
      >
        Download CSV
      </a>
    `);

    const downloadPromise = page.waitForEvent('download');

    await page.getByRole('link', { name: 'Download CSV' }).click();

    const download = await downloadPromise;
    const filePath = testInfo.outputPath(download.suggestedFilename());

    await download.saveAs(filePath);

    const csv = await fs.readFile(filePath, 'utf8');

    expect(csv).toContain('product_id,name');
    expect(csv).toContain('QA-001,Test Product');
  });
});
