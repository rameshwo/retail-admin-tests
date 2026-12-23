const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: false
  });

  try {
    const context = await browser.newContext({
      storageState: '.auth/user.json'
    });

    const page = await context.newPage();

    await page.goto('https://uatretailadmin.posapt.au/products', {
      waitUntil: 'domcontentloaded'
    });

    await page.waitForLoadState('networkidle').catch(() => {});

    if (page.url().includes('/login')) {
      throw new Error('Session expired: browser redirected to login.');
    }

    await page.getByRole('button', {
      name: 'Add product',
      exact: true
    }).click();

    await page.waitForTimeout(1500);

    const result = {
      url: page.url(),
      title: await page.title(),
      headings: await page.locator('h1,h2,h3,[role="heading"]').allInnerTexts(),

      forms: await page.locator('form').evaluateAll(forms =>
        forms.map(f => ({
          action: f.getAttribute('action'),
          method: f.getAttribute('method')
        }))
      ),

      fields: await page.locator(
        'input, select, textarea, [contenteditable="true"]'
      ).evaluateAll(elements =>
        elements.map(e => ({
          tag: e.tagName,
          type: e.getAttribute('type'),
          name: e.getAttribute('name'),
          id: e.id,
          label:
            (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)?.innerText) ||
            e.getAttribute('aria-label') ||
            e.getAttribute('placeholder'),
          required: e.required || e.getAttribute('aria-required') === 'true',
          options: e.tagName === 'SELECT'
            ? [...e.options].map(o => ({
                text: o.text,
                value: o.value
              }))
            : []
        }))
      ),

      buttons: await page.locator('button').evaluateAll(elements =>
        elements.map(e => ({
          text: e.innerText.trim(),
          type: e.getAttribute('type'),
          disabled: e.disabled
        }))
      ),

      inspectionOnly: true
    };

    fs.writeFileSync(
      'test-results/product-form-inventory.json',
      JSON.stringify(result, null, 2)
    );

    await page.screenshot({
      path: 'test-results/product-form-inventory.png',
      fullPage: true
    });

    console.log(JSON.stringify(result, null, 2));
    console.log('\nInspection complete. No form submitted.');

    await context.close();
  } finally {
    await browser.close();
  }
})();
