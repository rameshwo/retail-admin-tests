const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  if (!fs.existsSync('.auth/user.json')) {
    throw new Error('Missing .auth/user.json. Complete the approved login setup first.');
  }

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: false
  });

  const context = await browser.newContext({
    storageState: '.auth/user.json'
  });

  const page = await context.newPage();

  try {
    await page.goto('https://uatretailadmin.posapt.au', {
      waitUntil: 'domcontentloaded'
    });

    await page.waitForTimeout(5000);

    console.log('\n===== CURRENT PAGE =====');
    console.log('URL:', page.url());
    console.log('TITLE:', await page.title());

    console.log('\n===== NAVIGATION LINKS =====');
    console.log(await page.locator('a').evaluateAll(els =>
      els.map(e => ({
        text: e.innerText.trim(),
        href: e.getAttribute('href')
      })).filter(x => x.text || x.href)
    ));

    console.log('\n===== BUTTONS =====');
    console.log(await page.getByRole('button').evaluateAll(els =>
      els.map(e => e.innerText.trim()).filter(Boolean)
    ));

    console.log('\n===== LOGIN CHECK =====');
    console.log('Login fields:', await page.getByRole('textbox').count());

    const products = page.getByText('Products', { exact: true }).first();

    if (await products.count()) {
      await products.click();
      await page.waitForTimeout(3000);

      console.log('\n===== PRODUCTS PAGE =====');
      console.log('URL:', page.url());

      console.log('\n===== PRODUCTS BUTTONS =====');
      console.log(await page.getByRole('button').evaluateAll(els =>
        els.map(e => e.innerText.trim()).filter(Boolean)
      ));

      console.log('\n===== CREATE CONTROLS =====');
      console.log(await page.getByText(
        /add product|create product|new product/i
      ).allTextContents());

      await page.screenshot({
        path: 'test-results/products-discovery.png',
        fullPage: true
      });
    } else {
      console.log('Products navigation was not found automatically.');
    }

    console.log('\nDiscovery finished. No form was submitted.');
  } finally {
    await browser.close();
  }
})();
