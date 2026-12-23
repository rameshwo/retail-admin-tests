import { test as setup, expect } from '@playwright/test';
import fs from 'fs';

const STATE = '.auth/user.json';
const MAX_AGE_MS = 7 * 60 * 60 * 1000; // API token lives 8h

setup('login and save session', async ({ page }) => {
  // Reuse a recent saved session (e.g. from `npm run auth:manual`)
  if (process.env.REUSE_AUTH !== '0' && fs.existsSync(STATE) && Date.now() - fs.statSync(STATE).mtimeMs < MAX_AGE_MS) {
    console.log('Reusing saved session', STATE);
    return;
  }

  const email = process.env.USER_EMAIL;
  const password = process.env.USER_PASSWORD;
  if (!email || !password) throw new Error('Set USER_EMAIL and USER_PASSWORD in .env');

  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  await page.locator('input[type="email"], input[name*="email" i], input[name*="user" i], input[type="text"]').first().fill(email);
  await page.locator('input[type="password"]').first().fill(password);

  const loginResponse = page.waitForResponse(r => /login|auth|token/i.test(r.url()) && r.request().method() === 'POST', { timeout: 15_000 }).catch(() => null);
  await page.getByRole('button', { name: /log\s*in|sign\s*in|submit|continue/i }).first().click();
  const resp = await loginResponse;
  if (resp) console.log(`Login request: ${resp.status()} ${resp.url()}`);

  // OTP / verification step?
  const otp = page.locator('input[autocomplete="one-time-code"], input[name*="otp" i], input[name*="code" i], input[placeholder*="code" i]').first();
  if (await otp.isVisible({ timeout: 5000 }).catch(() => false)) {
    if (process.env.OTP_CODE) {
      await otp.fill(process.env.OTP_CODE);
      await page.getByRole('button', { name: /verify|confirm|submit|continue|log\s*in/i }).first().click();
    } else {
      throw new Error('The site is asking for an OTP/verification code. Run `npm run auth:manual` once, log in by hand, and the session will be reused.');
    }
  }

  try {
    await expect(page).not.toHaveURL(/login/, { timeout: 20_000 });
  } catch {
    const msgs = await page.locator('[role=alert], [class*=error i], [class*=toast i], [class*=invalid i], .text-red-500, .text-danger').allInnerTexts();
    throw new Error(`Still on the login page. Page messages: ${JSON.stringify(msgs.filter(Boolean))}\nBody text: ${(await page.locator('body').innerText()).slice(0, 400)}\nIf an OTP/captcha is involved, run \`npm run auth:manual\`.`);
  }

  fs.mkdirSync('.auth', { recursive: true });
  await page.context().storageState({ path: STATE });
});
