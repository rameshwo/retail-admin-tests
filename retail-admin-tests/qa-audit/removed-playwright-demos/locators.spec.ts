import { test, expect } from '@playwright/test';

test.describe('Playwright locator coverage', () => {

  test('locate elements by role and accessible name', async ({ page }) => {
    await page.setContent(`
      <h1>QA Locator Test</h1>
      <button>Sign in</button>
      <a href="#home">Home</a>
      <label>
        <input type="checkbox" />
        Subscribe
      </label>
    `);

    await expect(
      page.getByRole('heading', { name: 'QA Locator Test' })
    ).toBeVisible();

    await page.getByRole('checkbox', { name: 'Subscribe' }).check();

    await expect(
      page.getByRole('checkbox', { name: 'Subscribe' })
    ).toBeChecked();

    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(
      page.getByRole('link', { name: 'Home' })
    ).toBeVisible();
  });

  test('locate form fields by label and placeholder', async ({ page }) => {
    await page.setContent(`
      <label>
        User Name
        <input id="username" />
      </label>
      <input placeholder="name@example.com" />
      <label>
        Password
        <input type="password" />
      </label>
    `);

    await page.getByLabel('User Name').fill('QA User');

    await page.getByLabel('Password').fill('qa-test-password');

    await page
      .getByPlaceholder('name@example.com')
      .fill('qa@example.test');

    await expect(page.getByLabel('User Name'))
      .toHaveValue('QA User');

    await expect(page.getByLabel('Password'))
      .toHaveValue('qa-test-password');

    await expect(page.getByPlaceholder('name@example.com'))
      .toHaveValue('qa@example.test');
  });

  test('locate elements by text, alt text and title', async ({ page }) => {
    await page.setContent(`
      <span>Welcome, QA User</span>
      <img alt="QA logo" src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" />
      <span title="Issues count">25 issues</span>
    `);

    await expect(
      page.getByText('Welcome, QA User', { exact: true })
    ).toBeVisible();

    await expect(
      page.getByAltText('QA logo')
    ).toBeVisible();

    await expect(
      page.getByTitle('Issues count')
    ).toHaveText('25 issues');
  });

  test('locate elements by test ID', async ({ page }) => {
    await page.setContent(`
      <button data-testid="save-button">Save</button>
    `);

    await page.getByTestId('save-button').click();

    await expect(
      page.getByTestId('save-button')
    ).toBeVisible();
  });

  test('filter list items by text', async ({ page }) => {
    await page.setContent(`
      <ul>
        <li><h3>Product 1</h3><button>Add to cart</button></li>
        <li><h3>Product 2</h3><button>Add to cart</button></li>
      </ul>
    `);

    const product = page
      .getByRole('listitem')
      .filter({ hasText: 'Product 2' });

    await expect(product).toHaveCount(1);

    await product
      .getByRole('button', { name: 'Add to cart' })
      .click();
  });

  test('filter list items by child locator', async ({ page }) => {
    await page.setContent(`
      <ul>
        <li>
          <h3>Product 1</h3>
          <button>Buy</button>
        </li>
        <li>
          <h3>Product 2</h3>
          <button>Buy</button>
        </li>
      </ul>
    `);

    const product = page
      .getByRole('listitem')
      .filter({
        has: page.getByRole('heading', { name: 'Product 2' }),
      });

    await expect(product).toHaveCount(1);

    await expect(product).toContainText('Product 2');
  });

  test('filter elements by excluded text', async ({ page }) => {
    await page.setContent(`
      <ul>
        <li>Available Product</li>
        <li>Out of stock Product</li>
        <li>Available Product 2</li>
      </ul>
    `);

    const available = page
      .getByRole('listitem')
      .filter({ hasNotText: 'Out of stock' });

    await expect(available).toHaveCount(2);
  });

  test('combine locators using and and or', async ({ page }) => {
    await page.setContent(`
      <button title="Subscribe">Subscribe</button>
      <button>New</button>
    `);

    const subscribe = page
      .getByRole('button')
      .and(page.getByTitle('Subscribe'));

    await expect(subscribe).toHaveCount(1);

    await expect(subscribe).toBeVisible();

    const newButton = page.getByRole('button', { name: 'New' });
    const alternative = page.getByText('Subscribe');

    await expect(
      newButton.or(alternative).first()
    ).toBeVisible();
  });

  test('count and verify list text in order', async ({ page }) => {
    await page.setContent(`
      <ul>
        <li>apple</li>
        <li>banana</li>
        <li>orange</li>
      </ul>
    `);

    const items = page.getByRole('listitem');

    await expect(items).toHaveCount(3);

    await expect(items).toHaveText([
      'apple',
      'banana',
      'orange',
    ]);

    await expect(
      page.getByText('orange', { exact: true })
    ).toBeVisible();
  });

  test('use nth, first and last list locators', async ({ page }) => {
    await page.setContent(`
      <ul>
        <li>apple</li>
        <li>banana</li>
        <li>orange</li>
      </ul>
    `);

    const items = page.getByRole('listitem');

    await expect(items.first()).toHaveText('apple');
    await expect(items.nth(1)).toHaveText('banana');
    await expect(items.last()).toHaveText('orange');
  });

  test('locate elements using CSS and XPath fallback', async ({ page }) => {
    await page.setContent(`
      <main>
        <button id="save">Save</button>
        <p>QA locator content</p>
      </main>
    `);

    await expect(
      page.locator('css=button#save')
    ).toHaveText('Save');

    await expect(
      page.locator('xpath=//p')
    ).toHaveText('QA locator content');
  });

  test('locate elements inside Shadow DOM', async ({ page }) => {
    await page.setContent(`
      <div id="host"></div>

      <script>
        const host = document.querySelector('#host');
        const shadow = host.attachShadow({ mode: 'open' });

        shadow.innerHTML = '<button>Shadow Save</button>';
      </script>
    `);

    await expect(
      page.getByRole('button', { name: 'Shadow Save' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Shadow Save' }).click();
  });

  test('verify strict locator count before interaction', async ({ page }) => {
    await page.setContent(`
      <button>Save</button>
      <button>Cancel</button>
    `);

    const buttons = page.getByRole('button');

    await expect(buttons).toHaveCount(2);

    await expect(
      page.getByRole('button', { name: 'Save' })
    ).toHaveCount(1);

    await page.getByRole('button', { name: 'Save' }).click();
  });

});
