import { test, expect, type Page } from '@playwright/test';

const TEST_ORIGIN = 'https://isolation.test';

async function useMockOrigin(page: Page) {
  await page.route(`${TEST_ORIGIN}/**`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: `<!DOCTYPE html>
        <html>
          <head><title>Browser Context Isolation Test</title></head>
          <body><h1>Browser Context Isolation Test</h1></body>
        </html>`,
    });
  });

  await page.goto(`${TEST_ORIGIN}/`);
}

test.describe('Playwright browser context isolation', () => {

  test('each test receives an isolated browser context', async ({
    page,
    context,
  }) => {
    await useMockOrigin(page);

    await page.evaluate(() => {
      localStorage.setItem('qa-test', 'first-test');
      sessionStorage.setItem('qa-session', 'first-test');
    });

    const values = await page.evaluate(() => ({
      local: localStorage.getItem('qa-test'),
      session: sessionStorage.getItem('qa-session'),
    }));

    expect(values.local).toBe('first-test');
    expect(values.session).toBe('first-test');
    expect(context.pages()).toContain(page);
  });

  test('new browser context starts with clean storage', async ({
    browser,
  }) => {
    const context = await browser.newContext();

    try {
      const page = await context.newPage();
      await useMockOrigin(page);

      const values = await page.evaluate(() => ({
        local: localStorage.length,
        session: sessionStorage.length,
      }));

      expect(values.local).toBe(0);
      expect(values.session).toBe(0);
    } finally {
      await context.close();
    }
  });

  test('cookies are isolated between browser contexts', async ({
    browser,
  }) => {
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();

    try {
      await contextA.addCookies([{
        name: 'qa-isolation',
        value: 'context-a',
        url: TEST_ORIGIN,
      }]);

      const cookiesA = await contextA.cookies(TEST_ORIGIN);
      const cookiesB = await contextB.cookies(TEST_ORIGIN);

      expect(cookiesA.some(
        cookie => cookie.name === 'qa-isolation'
      )).toBeTruthy();

      expect(cookiesB.some(
        cookie => cookie.name === 'qa-isolation'
      )).toBeFalsy();
    } finally {
      await contextA.close();
      await contextB.close();
    }
  });

  test('multiple contexts maintain independent page state', async ({
    browser,
  }) => {
    const adminContext = await browser.newContext();
    const userContext = await browser.newContext();

    try {
      const adminPage = await adminContext.newPage();
      const userPage = await userContext.newPage();

      await useMockOrigin(adminPage);
      await useMockOrigin(userPage);

      await adminPage.evaluate(() => {
        localStorage.setItem('role', 'admin');
      });

      await userPage.evaluate(() => {
        localStorage.setItem('role', 'user');
      });

      const adminRole = await adminPage.evaluate(
        () => localStorage.getItem('role')
      );

      const userRole = await userPage.evaluate(
        () => localStorage.getItem('role')
      );

      expect(adminRole).toBe('admin');
      expect(userRole).toBe('user');
    } finally {
      await adminContext.close();
      await userContext.close();
    }
  });

  test('context permissions are independently configured', async ({
    browser,
  }) => {
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();

    try {
      await contextA.grantPermissions(
        ['geolocation'],
        { origin: TEST_ORIGIN }
      );

      const pageA = await contextA.newPage();
      const pageB = await contextB.newPage();

      await useMockOrigin(pageA);
      await useMockOrigin(pageB);

      const permissionA = await pageA.evaluate(async () => {
        return (await navigator.permissions.query({
          name: 'geolocation',
        })).state;
      });

      const permissionB = await pageB.evaluate(async () => {
        return (await navigator.permissions.query({
          name: 'geolocation',
        })).state;
      });

      expect(permissionA).toBe('granted');
      expect(permissionB).toBe('prompt');
    } finally {
      await contextA.close();
      await contextB.close();
    }
  });
});
