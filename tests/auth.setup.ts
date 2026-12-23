
import { test as setup, expect } from '@playwright/test';
import fs from 'fs';

const BASE_URL = 'https://uatretailadmin.posapt.au';
const STATE = '.auth/user.json';
const MAX_AGE_MS = 7 * 60 * 60 * 1000;

setup('validate or create authenticated session', async ({ page, browser }) => {
  fs.mkdirSync('.auth', { recursive: true });

  // Reuse a recent authenticated session.
  if (
    process.env.REUSE_AUTH !== '0' &&
    fs.existsSync(STATE) &&
    Date.now() - fs.statSync(STATE).mtimeMs < MAX_AGE_MS
  ) {
    let valid = false;
    let validationContext;

    try {
      validationContext = await browser.newContext({
        baseURL: BASE_URL,
        storageState: STATE,
        ignoreHTTPSErrors: true,
      });

      const validationPage = await validationContext.newPage();

      await validationPage.goto(BASE_URL, {
        waitUntil: 'domcontentloaded',
      });

      valid =
        validationPage.url().startsWith(BASE_URL) &&
        !/\/login(?:[/?#]|$)/i.test(validationPage.url()) &&
        !(await validationPage
          .locator('input[type="password"]')
          .isVisible()
          .catch(() => false));

    } catch (error) {
      console.log('Session validation error:', String(error));
      valid = false;
    } finally {
      await validationContext?.close();
    }

    if (valid) {
      console.log('Saved authentication state validated and reused.');
      return;
    }

    console.log('Saved authentication state is invalid or expired.');
  }

  // Authenticate only when session reuse fails.
  const email = process.env.USER_EMAIL;
  const password = process.env.USER_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'Authentication requires USER_EMAIL and USER_PASSWORD in the local .env file.'
    );
  }

  await page.goto(`${BASE_URL}/login`, {
    waitUntil: 'domcontentloaded',
  });

  await page.locator(
    'input[type="email"], input[name*="email" i], input[name*="user" i], input[type="text"]'
  ).first().fill(email);

  await page.locator('input[type="password"]').first().fill(password);

    // Diagnostic: capture login network activity without exposing credentials.
  page.on('request', request => {
    if (request.method() === 'POST') {
      console.log(
        '[LOGIN REQUEST]',
        new URL(request.url()).pathname
      );
    }
  });

  page.on('response', async response => {
    if (response.request().method() === 'POST') {
      console.log(
        '[LOGIN RESPONSE]',
        new URL(response.url()).pathname,
        'HTTP',
        response.status()
      );

      try {
        const contentType = response.headers()['content-type'] || '';

        if (contentType.includes('application/json')) {
          const body = await response.json();

          console.log(
            '[LOGIN RESPONSE BODY]',
            JSON.stringify({
              success: body.success,
              status: body.status,
              message: body.message,
              error: body.error,
              keys: Object.keys(body)
            })
          );
        }
      } catch {
        console.log('[LOGIN RESPONSE BODY] Could not read JSON.');
      }
    }
  });

  await page.getByRole('button', {
    name: /sign\s*in|log\s*in|submit|continue/i,
  }).first().click();

  await page.waitForTimeout(5000);

  const visibleErrors = await page.locator(
    '[role="alert"], [aria-invalid="true"], .error, .text-danger'
  ).allTextContents();

  console.log('[LOGIN VISIBLE ERRORS]', JSON.stringify(visibleErrors));
  console.log('[LOGIN FINAL URL]', page.url());

  const otp = page.locator(
    'input[autocomplete="one-time-code"], input[name*="otp" i], input[name*="code" i], input[placeholder*="code" i]'
  ).first();

  const otpVisible = await otp.waitFor({
    state: 'visible',
    timeout: 5000,
  }).then(() => true).catch(() => false);

  if (otpVisible) {
    if (process.env.OTP_CODE) {
      await otp.fill(process.env.OTP_CODE);

      await page.getByRole('button', {
        name: /verify|confirm|submit|continue|log\s*in/i,
      }).first().click();
    } else {
      throw new Error(
        'OTP verification is required. Complete authentication manually.'
      );
    }
  }
  console.log('\n========== LOGIN FORM DIAGNOSTICS ==========');

  const formInfo = await page.locator('form').evaluateAll(forms =>
    forms.map(form => ({
      action: form.getAttribute('action'),
      method: form.getAttribute('method'),
      valid: (form as HTMLFormElement).checkValidity(),
      fields: Array.from(form.querySelectorAll('input')).map(input => ({
        type: input.type,
        name: input.name,
        required: input.required,
        valid: input.checkValidity(),
        validationMessage: input.validationMessage,
        hasValue: Boolean(input.value),
      })),
      buttons: Array.from(form.querySelectorAll('button')).map(button => ({
        text: button.innerText,
        type: button.type,
        disabled: button.disabled,
      })),
    }))
  );

  console.log('[FORM INFO]', JSON.stringify(formInfo, null, 2));

  page.on('request', request => {
    console.log(
      '[ALL REQUESTS]',
      request.method(),
      new URL(request.url()).pathname
    );
  });

  page.on('console', message => {
    if (message.type() === 'error') {
      console.log('[BROWSER CONSOLE ERROR]', message.text());
    }
  });

  page.on('pageerror', error => {
    console.log('[PAGE ERROR]', error.message);
  });
  await expect(page).not.toHaveURL(/\/login(?:[/?#]|$)/i, {
    timeout: 30000,
  });

  await page.context().storageState({ path: STATE });

  console.log('Authenticated browser state saved.');
});
