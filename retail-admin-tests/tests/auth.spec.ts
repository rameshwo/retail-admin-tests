import { test, expect } from '@playwright/test';

test.describe('login page (no session)', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('wrong password is rejected', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input[type="email"], input[type="text"]').first().fill('wrong@example.com');
    await page.locator('input[type="password"]').first().fill('WrongPass#1');
    await page.getByRole('button', { name: /log\s*in|sign\s*in|submit/i }).click();
    await expect(page).toHaveURL(/login/);
  });

  test('empty login shows validation', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /log\s*in|sign\s*in|submit/i }).click();
    await expect(page).toHaveURL(/login/);
  });

  test('invalid email is rejected by the login field', async ({ page }) => {
    await page.goto('/login');
    const email = page.locator('input[type="email"], input[autocomplete="username"], input[name*="email" i]').first();
    await email.fill('missing-domain@');
    await page.locator('input[type="password"]').first().fill('NotARealPassword!');
    await page.getByRole('button', { name: /log\s*in|sign\s*in|submit/i }).click();
    expect(await email.evaluate((el: HTMLInputElement) => el.checkValidity())).toBe(false);
    await expect(page).toHaveURL(/login/);
  });

  test('password field masks entered characters', async ({ page }) => {
    await page.goto('/login');
    const password = page.locator('input[type="password"]').first();
    await password.fill('MaskingCheck123!');
    await expect(password).toHaveAttribute('type', 'password');
  });

  test('protected page redirects to login', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/login/);
  });
});

test('logout works', async ({ page }) => {
  await page.goto('/');
  const out = page.getByRole('button', { name: /log\s*out|sign\s*out/i }).or(page.getByRole('link', { name: /log\s*out|sign\s*out/i })).first();
  if (!(await out.isVisible())) {
    await page.getByRole('button', { name: /profile|account|user|avatar/i }).first().click().catch(() => {});
  }
  await out.click();
  await expect(page).toHaveURL(/login/);
});
