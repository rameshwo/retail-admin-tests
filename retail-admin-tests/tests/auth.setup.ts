import { test as setup, expect } from '@playwright/test';
import fs from 'fs';

const STATE = '.auth/user.json';
const MAX_AGE_MS = 7 * 60 * 60 * 1000;

setup('validate or create authenticated session', async ({ page, browser }) => {
  fs.mkdirSync('.auth', { recursive: true });

  // Validate the existing state instead of trusting its file age alone.
  if (
    process.env.REUSE_AUTH !== '0' &&
    fs.existsSync(STATE) &&
    Date.now() - fs.statSync(STATE).mtimeMs < MAX_AGE_MS
  ) {
    let valid = false;
    let validationContext;

    try {
      validationContext = await browser.newContext({
        storageState: STATE,
      });

      const validationPage = await validationContext.newPage();
      await validationPage.goto('/');
      await validationPage.waitForLoadState('domcontentloaded');

      valid =
        !/\/login(?:[/?#]|$)/i.test(validationPage.url()) &&
        !(await validationPage.locator('input[type="password"]').isVisible().catch(() => false));
    } catch {
      valid = false;
    } finally {
      await validationContext?.close();
    }

    if (valid) {
      console.log('Saved authentication state validated and reused.');
      return;
    }

    console.log('Saved authentication state is invalid or expired. Reauthentication required.');
  }

  const email = process.env.USER_EMAIL;
  const password = process.env.USER_PASSWORD;

  if (!email || !password) {
    throw new Error('Authentication requires USER_EMAIL and USER_PASSWORD in the local .env file.');
  }

  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');

  await page.locator(
    'input[type="email"], input[name*="email" i], input[name*="user" i], input[type="text"]'
  ).first().fill(email);

  await page.locator('input[type="password"]').first().fill(password);

  const loginResponse = page.waitForResponse(
    response =>
      /login|auth|token/i.test(response.url()) &&
      response.request().method() === 'POST',
    { timeout: 15_000 }
  ).catch(() => null);

  await page.getByRole(
    'button',
    { name: /log\s*in|sign\s*in|submit|continue/i }
  ).first().click();

  const response = await loginResponse;
  if (response) {
    console.log(`Login request completed with HTTP ${response.status()}.`);
  }

  const otp = page.locator(
    'input[autocomplete="one-time-code"], input[name*="otp" i], input[name*="code" i], input[placeholder*="code" i]'
  ).first();

  const otpVisible = await otp.waitFor({
    state: 'visible',
    timeout: 5_000,
  }).then(() => true).catch(() => false);

  if (otpVisible) {
    if (process.env.OTP_CODE) {
      await otp.fill(process.env.OTP_CODE);
      await page.getByRole(
        'button',
        { name: /verify|confirm|submit|continue|log\s*in/i }
      ).first().click();
    } else {
      throw new Error(
        'OTP verification is required. Run npm run auth:manual and complete verification.'
      );
    }
  }

  await expect(page).not.toHaveURL(/\/login(?:[/?#]|$)/i, {
    timeout: 30_000,
  });

  await page.context().storageState({ path: STATE });

  console.log('Authenticated browser state saved.');
});
