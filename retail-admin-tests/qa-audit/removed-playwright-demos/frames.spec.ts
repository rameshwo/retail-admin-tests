import { test, expect } from '@playwright/test';

test.describe('Playwright frame handling', () => {

  test('interact with iframe using frameLocator', async ({ page }) => {
    await page.setContent(`
      <iframe
        class="frame-class"
        title="Login frame"
        srcdoc="
          <label for='username'>User Name</label>
          <input id='username' />
          <button>Login</button>
        ">
      </iframe>
    `);

    const username = page
      .frameLocator('.frame-class')
      .getByLabel('User Name');

    await username.fill('QA Test User');

    await expect(username).toHaveValue('QA Test User');

    await page
      .frameLocator('.frame-class')
      .getByRole('button', { name: 'Login' })
      .click();
  });

  test('access frame using its name', async ({ page }) => {
    await page.setContent(`
      <iframe
        name="frame-login"
        title="Login frame"
        srcdoc="<input id='username-input' />">
      </iframe>
    `);

    const frame = page.frame('frame-login');

    expect(frame).not.toBeNull();

    await frame!.locator('#username-input').fill('QA User');

    await expect(
      frame!.locator('#username-input')
    ).toHaveValue('QA User');
  });

  test('access frame using its URL', async ({ page }) => {
    await page.setContent(`
      <iframe
        title="URL frame"
        srcdoc="<input id='username-input' />">
      </iframe>
    `);

    const frame = page.frame({
      url: /about:srcdoc/,
    });

    expect(frame).not.toBeNull();

    await frame!.locator('#username-input').fill('URL Frame User');

    await expect(
      frame!.locator('#username-input')
    ).toHaveValue('URL Frame User');
  });

  test('verify frame attachment and count', async ({ page }) => {
    await page.setContent(`
      <iframe title="First frame" srcdoc="<p>First</p>"></iframe>
      <iframe title="Second frame" srcdoc="<p>Second</p>"></iframe>
    `);

    await expect(
      page.locator('iframe')
    ).toHaveCount(2);

    expect(page.frames()).toHaveLength(3);
  });

});
