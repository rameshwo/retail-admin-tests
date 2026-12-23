const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({
      storageState: '.auth/user.json',
      ignoreHTTPSErrors: true,
      viewport: { width: 1440, height: 1000 }
    });

    const page = await context.newPage();

    await page.goto(
      'https://uatretailadmin.posapt.au/inventory',
      { waitUntil: 'domcontentloaded' }
    );

    await page.waitForTimeout(3000);

    const inventory = await page.evaluate(() => {
      const visible = el => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 &&
          s.display !== 'none' && s.visibility !== 'hidden';
      };

      const elements = selector =>
        Array.from(document.querySelectorAll(selector))
          .filter(visible);

      return {
        url: location.href,
        title: document.title,

        headings: elements(
          'h1,h2,h3,[role="heading"]'
        ).map(el => ({
          tag: el.tagName,
          text: el.innerText.trim()
        })),

        navigation: elements(
          'a,[role="tab"],[role="menuitem"]'
        ).map(el => ({
          tag: el.tagName,
          text: el.innerText.trim(),
          href: el.getAttribute('href'),
          role: el.getAttribute('role'),
          ariaLabel: el.getAttribute('aria-label')
        })),

        buttons: elements(
          'button,[role="button"]'
        ).map(el => ({
          text: el.innerText.trim(),
          ariaLabel: el.getAttribute('aria-label'),
          title: el.getAttribute('title'),
          disabled: el.disabled === true
        })),

        fields: elements(
          'input,select,textarea,[role="combobox"],[role="checkbox"]'
        ).map(el => ({
          tag: el.tagName,
          type: el.getAttribute('type'),
          name: el.getAttribute('name'),
          id: el.id || null,
          placeholder: el.getAttribute('placeholder'),
          ariaLabel: el.getAttribute('aria-label'),
          required: el.required === true,
          options: el.tagName === 'SELECT'
            ? Array.from(el.options).map(o => ({
                text: o.text.trim(),
                value: o.value
              }))
            : []
        })),

        tables: elements(
          'table,[role="grid"],[role="table"]'
        ).map(el => el.innerText.trim().slice(0, 5000)),

        pageText: document.body.innerText.slice(0, 12000)
      };
    });

    fs.mkdirSync('test-results', { recursive: true });

    fs.writeFileSync(
      'test-results/inventory-ui-inventory.json',
      JSON.stringify(inventory, null, 2)
    );

    await page.screenshot({
      path: 'test-results/inventory-current-page.png',
      fullPage: true
    });

    console.log(JSON.stringify(inventory, null, 2));
    console.log('\nSaved inventory-ui-inventory.json');
    console.log('Saved inventory-current-page.png');

    await context.close();
  } finally {
    await browser.close();
  }
})();
