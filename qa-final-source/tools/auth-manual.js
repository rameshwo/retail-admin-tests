// Opens a real browser so you can log in by hand (OTP, captcha, anything), then saves the session.
require('dotenv/config');
const fs = require('fs');
const { chromium } = require('@playwright/test');

(async () => {
  const base = process.env.BASE_URL || 'https://uatretailadmin.posapt.au';
  const browser = await chromium.launch({
    headless: false,
    channel: 'chrome',
  });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(base + '/login');
  console.log('\nLog in in the browser window that just opened (enter the OTP if asked).');
  console.log('Waiting up to 5 minutes for you to reach the dashboard...\n');
  await page.waitForURL(u => !/login/i.test(u.pathname), { timeout: 300000 });
  await page.waitForLoadState('networkidle');
  fs.mkdirSync('.auth', { recursive: true });
  await ctx.storageState({ path: '.auth/user.json' });
  console.log('Saved .auth/user.json - you can now run the tests (session is reused for ~7 hours).');
  await browser.close();
})();
