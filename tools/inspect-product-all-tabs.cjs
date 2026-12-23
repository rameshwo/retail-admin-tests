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

    await page.goto('https://uatretailadmin.posapt.au/products');
    await page.getByRole('button', {
      name: 'Add product',
      exact: true
    }).click();

    await page.waitForURL('**/products/new');
    await page.waitForTimeout(700);

    const tabNames = [
      'Details',
      'Locations',
      'Item',
      'Price',
      'Cost & suppliers',
      'Stock',
      'Industry details',
      'Batch & traceability',
      'Online & shipping',
      'Governance'
    ];

    const results = [];

    for (const tabName of tabNames) {
      const tab = page.getByRole('tab', {
        name: tabName,
        exact: true
      });

      await tab.click();
      await page.waitForTimeout(300);

      const data = await page.evaluate(() => {
        const visible = el => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return r.width > 0 && r.height > 0 &&
            s.display !== 'none' &&
            s.visibility !== 'hidden';
        };

        return {
          selectedTab: [...document.querySelectorAll('[role="tab"]')]
            .filter(el => el.getAttribute('aria-selected') === 'true')
            .map(el => el.innerText.trim()),

          fields: [...document.querySelectorAll(
            'input,textarea,select,[role="combobox"],[role="textbox"]'
          )].filter(visible).map(el => ({
            tag: el.tagName,
            type: el.getAttribute('type'),
            id: el.id,
            placeholder: el.getAttribute('placeholder'),
            ariaLabel: el.getAttribute('aria-label'),
            value: el.value,
            checked: el.checked,
            options: el.tagName === 'SELECT'
              ? [...el.options].map(o => ({
                  text: o.text,
                  value: o.value
                }))
              : undefined,
            parentText: el.parentElement?.innerText?.trim().slice(0, 300),
            html: el.outerHTML.slice(0, 1000)
          })),

          buttons: [...document.querySelectorAll('button')]
            .filter(visible)
            .map(el => ({
              text: el.innerText.trim(),
              ariaLabel: el.getAttribute('aria-label'),
              type: el.type
            })),

          visibleText: document.body.innerText.slice(-7000),

          panels: [...document.querySelectorAll(
            '.editor-panel,[role="tabpanel"]'
          )].filter(visible).map(el => ({
            className: el.className,
            text: el.innerText.trim().slice(0, 7000),
            html: el.outerHTML.slice(0, 10000)
          }))
        };
      });

      results.push({
        tab: tabName,
        ...data
      });

      console.log(`Inspected tab: ${tabName}`);
    }

    fs.mkdirSync('test-results', { recursive: true });

    fs.writeFileSync(
      'test-results/product-all-tabs.json',
      JSON.stringify(results, null, 2)
    );

    console.log('\nSaved: test-results/product-all-tabs.json');
    console.log('Read-only tab inspection completed.');

    await context.close();
  } finally {
    await browser.close();
  }
})();
