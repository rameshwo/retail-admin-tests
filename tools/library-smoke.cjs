'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');

const BASE_URL = (
  process.env.BASE_URL || 'https://uatretailadmin.posapt.au'
).replace(/\/+$/, '');

const OUTPUT_DIR = path.resolve('test-results');

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  let browser;
  let desktopContext;
  let mobileContext;

  try {
    console.log('Starting Playwright Library...');
    console.log(`Target: ${BASE_URL}`);

    browser = await chromium.launch({
      channel: 'chrome',
      headless: process.env.LIBRARY_HEADLESS === '1',
      slowMo: Number(process.env.LIBRARY_SLOWMO || 0)
    });

    // Desktop browser context
    desktopContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      ignoreHTTPSErrors: false
    });

    const desktopPage = await desktopContext.newPage();

    // Demonstrate Library network interception.
    await desktopContext.route('**/*.jpg', route => route.abort());

    const response = await desktopPage.goto(`${BASE_URL}/login`, {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });

    assert.ok(response, 'The login page did not return a response.');
    assert.ok(
      response.status() < 500,
      `Server returned HTTP ${response.status()}`
    );

    const title = await desktopPage.title();

    await desktopPage.screenshot({
      path: path.join(OUTPUT_DIR, 'library-desktop.png'),
      fullPage: true
    });

    console.log(`Desktop HTTP status: ${response.status()}`);
    console.log(`Page title: ${title}`);

    // Mobile emulation using Playwright device descriptors.
    mobileContext = await browser.newContext({
      ...devices['iPhone 11']
    });

    const mobilePage = await mobileContext.newPage();

    const mobileResponse = await mobilePage.goto(`${BASE_URL}/login`, {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });

    assert.ok(mobileResponse, 'Mobile page did not return a response.');
    assert.ok(
      mobileResponse.status() < 500,
      `Mobile server returned HTTP ${mobileResponse.status()}`
    );

    await mobilePage.screenshot({
      path: path.join(OUTPUT_DIR, 'library-mobile.png'),
      fullPage: true
    });

    console.log(`Mobile HTTP status: ${mobileResponse.status()}`);
    console.log('PLAYWRIGHT LIBRARY SMOKE TEST PASSED');
  } finally {
    // Library requires explicit cleanup.
    if (mobileContext) await mobileContext.close();
    if (desktopContext) await desktopContext.close();
    if (browser) await browser.close();

    console.log('Browser resources closed.');
  }
}

main().catch(error => {
  console.error('PLAYWRIGHT LIBRARY SMOKE TEST FAILED');
  console.error(error);
  process.exitCode = 1;
});
