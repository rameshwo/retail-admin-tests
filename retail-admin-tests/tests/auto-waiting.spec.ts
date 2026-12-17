import { test, expect } from '@playwright/test';

test.describe('Playwright auto-waiting and actionability', () => {
  test.beforeEach(async ({ page }) => {
    await page.setContent(`
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; }
            #overlay {
              position: fixed;
              inset: 0;
              background: rgba(0,0,0,.15);
              z-index: 10;
            }
            #hidden-field { display: none; }
            #transparent { opacity: 0; }
          </style>
        </head>
        <body>
          <h1>Playwright actionability test page</h1>
          <button id="delayed-button" disabled>Delayed button</button>
          <button id="covered-button">Covered button</button>
          <div id="overlay"></div>
          <input id="hidden-field" aria-label="Hidden field" />
          <input id="editable-field" aria-label="Editable field" />
          <input id="readonly-field" aria-label="Readonly field" readonly />
          <button id="disabled-button" disabled>Disabled button</button>
          <button id="transparent">Transparent button</button>
          <div id="status">Waiting</div>
          <div id="delayed-text">Before update</div>
          <fieldset disabled>
            <button id="fieldset-button">Fieldset disabled</button>
          </fieldset>
        </body>
      </html>
    `);
  });

  test('click waits until a button becomes enabled', async ({ page }) => {
    const button = page.locator('#delayed-button');

    await page.evaluate(() => {
      window.setTimeout(() => {
        const element = document.querySelector('#delayed-button') as HTMLButtonElement;
        element.disabled = false;
      }, 500);
    });

    await button.click();
    await expect(button).toBeEnabled();
  });

  test('click waits until an overlay stops intercepting pointer events', async ({ page }) => {
    const button = page.locator('#covered-button');

    await page.evaluate(() => {
      window.setTimeout(() => {
        document.querySelector('#overlay')?.remove();
      }, 500);
    });

    await button.click();
    await expect(page.locator('#overlay')).toBeHidden();
  });

  test('fill waits until an input becomes visible', async ({ page }) => {
    const field = page.getByRole('textbox', { name: 'Hidden field' });

    await page.evaluate(() => {
      window.setTimeout(() => {
        (document.querySelector('#hidden-field') as HTMLInputElement).style.display = 'block';
      }, 500);
    });

    await field.fill('Auto-waited input');
    await expect(field).toHaveValue('Auto-waited input');
  });

  test('auto-retrying assertion waits for text to update', async ({ page }) => {
    const status = page.locator('#delayed-text');

    await page.evaluate(() => {
      window.setTimeout(() => {
        document.querySelector('#delayed-text')!.textContent = 'Updated successfully';
      }, 500);
    });

    await expect(status).toHaveText('Updated successfully');
  });

  test('checks enabled, disabled and editable states', async ({ page }) => {
    await expect(page.locator('#editable-field')).toBeEditable();
    await expect(page.locator('#readonly-field')).not.toBeEditable();
    await expect(page.locator('#disabled-button')).toBeDisabled();
    await expect(page.locator('#delayed-button')).toBeDisabled();
    await expect(page.locator('#fieldset-button')).toBeDisabled();
  });

  test('checks visibility and attachment semantics', async ({ page }) => {
    await expect(page.locator('#covered-button')).toBeAttached();
    await expect(page.locator('#covered-button')).toBeVisible();
    await expect(page.locator('#hidden-field')).toBeHidden();

    // Playwright considers opacity: 0 visible if the element has a non-empty box.
    await expect(page.locator('#transparent')).toBeVisible();
  });

  test('checks focus and value assertions', async ({ page }) => {
    const field = page.locator('#editable-field');

    await field.focus();
    await expect(field).toBeFocused();

    await field.fill('POSAPT QA');
    await expect(field).toHaveValue('POSAPT QA');
    await expect(field).toHaveAttribute('aria-label', 'Editable field');
  });

  test('checks viewport visibility', async ({ page }) => {
    await expect(page.locator('h1')).toBeInViewport();
  });

  test('checks page title and URL assertions', async ({ page }) => {
    await page.evaluate(() => {
      document.title = 'Playwright Auto-waiting QA';
    });

    await expect(page).toHaveTitle('Playwright Auto-waiting QA');
    await expect(page).toHaveURL(/about:blank/);
  });
});
