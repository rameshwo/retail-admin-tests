import { test, expect } from '@playwright/test';

const BASE_URL = 'https://navigation.test';

async function setupNavigationMocks(page: import('@playwright/test').Page) {
  await page.route(`${BASE_URL}/**`, async route => {
    const url = new URL(route.request().url());

    const pages: Record<string, string> = {
      '/home': `
        <!DOCTYPE html>
        <html>
          <head><title>Navigation Home</title></head>
          <body>
            <h1>Home page</h1>
            <a href="/login">Login</a>
            <a href="/products">Products</a>
          </body>
        </html>
      `,
      '/login': `
        <!DOCTYPE html>
        <html>
          <head><title>Login Page</title></head>
          <body><h1>Login page</h1></body>
        </html>
      `,
      '/products': `
        <!DOCTYPE html>
        <html>
          <head><title>Products Page</title></head>
          <body><h1>Products page</h1></body>
        </html>
      `,
    };

    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: pages[url.pathname] || '<h1>Not found</h1>',
    });
  });
}

test('Navigation - open a URL directly', async ({ page }) => {
  await setupNavigationMocks(page);

  await page.goto(`${BASE_URL}/home`);

  await expect(page).toHaveURL(`${BASE_URL}/home`);
  await expect(page).toHaveTitle('Navigation Home');
  await expect(page.getByRole('heading', { name: 'Home page' })).toBeVisible();
});

test('Navigation - click a link and wait for the URL', async ({ page }) => {
  await setupNavigationMocks(page);

  await page.goto(`${BASE_URL}/home`);

  const navigation = page.waitForURL('**/login');

  await page.getByRole('link', { name: 'Login' }).click();

  await navigation;

  await expect(page.getByRole('heading', { name: 'Login page' })).toBeVisible();
});

test('Navigation - navigate between pages using back and forward', async ({ page }) => {
  await setupNavigationMocks(page);

  await page.goto(`${BASE_URL}/home`);
  await page.getByRole('link', { name: 'Products' }).click();

  await expect(page).toHaveURL(`${BASE_URL}/products`);
  await expect(page.getByRole('heading', { name: 'Products page' })).toBeVisible();

  await page.goBack();

  await expect(page).toHaveURL(`${BASE_URL}/home`);
  await expect(page.getByRole('heading', { name: 'Home page' })).toBeVisible();

  await page.goForward();

  await expect(page).toHaveURL(`${BASE_URL}/products`);
  await expect(page.getByRole('heading', { name: 'Products page' })).toBeVisible();
});

test('Navigation - capture DOMContentLoaded and load events', async ({ page }) => {
  await setupNavigationMocks(page);

  const events: string[] = [];

  page.on('domcontentloaded', () => events.push('domcontentloaded'));
  page.on('load', () => events.push('load'));

  await page.goto(`${BASE_URL}/home`);

  expect(events).toContain('domcontentloaded');
  expect(events).toContain('load');
});

test('Navigation - wait for a client-side redirect', async ({ page }) => {
  // Register general mocks first.
  await setupNavigationMocks(page);

  // Register the specific redirect route after general mocks.
  await page.route(`${BASE_URL}/redirect`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: `
        <!DOCTYPE html>
        <html>
          <body>
            <h1>Redirecting</h1>
            <script>
              window.location.href = '/login';
            </script>
          </body>
        </html>
      `,
    });
  });

  const navigation = page.waitForURL('**/login');

  await page.goto(`${BASE_URL}/redirect`);

  await navigation;

  await expect(page).toHaveURL(`${BASE_URL}/login`);
  await expect(page.getByRole('heading', { name: 'Login page' })).toBeVisible();
});

