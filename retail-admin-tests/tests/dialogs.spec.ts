
import { test, expect } from '@playwright/test';

test.describe('Browser Dialogs', () => {
  test('handles alert dialog', async ({ page }) => {
    await page.setContent(`
      <button onclick="alert('QA alert')">Show alert</button>
    `);

    page.once('dialog', async dialog => {
      expect(dialog.type()).toBe('alert');
      expect(dialog.message()).toBe('QA alert');
      await dialog.accept();
    });

    await page.getByRole('button', { name: 'Show alert' }).click();
  });

  test('accepts confirm dialog', async ({ page }) => {
    await page.setContent(`
      <button onclick="
        document.querySelector('#result').textContent =
          confirm('Continue?') ? 'Accepted' : 'Cancelled'
      ">Confirm</button>
      <p id="result"></p>
    `);

    page.once('dialog', async dialog => {
      expect(dialog.type()).toBe('confirm');
      await dialog.accept();
    });

    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page.locator('#result')).toHaveText('Accepted');
  });

  test('dismisses confirm dialog', async ({ page }) => {
    await page.setContent(`
      <button onclick="
        document.querySelector('#result').textContent =
          confirm('Continue?') ? 'Accepted' : 'Cancelled'
      ">Confirm</button>
      <p id="result"></p>
    `);

    page.once('dialog', async dialog => {
      expect(dialog.type()).toBe('confirm');
      await dialog.dismiss();
    });

    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page.locator('#result')).toHaveText('Cancelled');
  });

  test('accepts prompt and records response', async ({ page }) => {
    await page.setContent(`
      <button onclick="
        document.querySelector('#result').textContent =
          prompt('Enter value') || 'Empty'
      ">Enter value</button>
      <p id="result"></p>
    `);

    page.once('dialog', async dialog => {
      expect(dialog.type()).toBe('prompt');
      await dialog.accept('QA test value');
    });

    await page.getByRole('button', { name: 'Enter value' }).click();
    await expect(page.locator('#result')).toHaveText('QA test value');
  });

  test('handles beforeunload confirmation', async ({ page }) => {
    await page.goto('about:blank');

    await page.evaluate(() => {
      window.addEventListener('beforeunload', event => {
        event.preventDefault();
        event.returnValue = '';
      });
    });

    const dialogPromise = page.waitForEvent('dialog');

    await page.close({ runBeforeUnload: true });

    const dialog = await dialogPromise;
    expect(dialog.type()).toBe('beforeunload');
    await dialog.dismiss();

    expect(page.isClosed()).toBe(false);
  });

  test('intercepts print invocation without opening print UI', async ({ page }) => {
    await page.setContent(`
      <button onclick="window.print()">Print</button>
      <p id="result">Not printed</p>
    `);

    await page.evaluate(() => {
      window.print = () => {
        document.querySelector('#result')!.textContent = 'Print requested';
      };
    });

    await page.getByRole('button', { name: 'Print' }).click();
    await expect(page.locator('#result')).toHaveText('Print requested');
  });
});
