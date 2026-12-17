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
      throw new Error('Authentication expired.');
    }

    await page.getByRole('button', {
      name: 'Add product',
      exact: true
    }).click();

    await page.waitForURL('**/products/new', {
      timeout: 15000
    });

    await page.waitForLoadState('networkidle').catch(() => {});

    const result = await page.evaluate(() => {
      const visible = element => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();

        return style.display !== 'none' &&
          style.visibility !== 'hidden' &&
          rect.width > 0 &&
          rect.height > 0;
      };

      return {
        url: location.href,

        buttons: [...document.querySelectorAll('button')]
          .filter(visible)
          .map((element, index) => ({
            index,
            text: element.innerText.trim(),
            ariaLabel: element.getAttribute('aria-label'),
            role: element.getAttribute('role'),
            title: element.getAttribute('title'),
            type: element.getAttribute('type'),
            outerHTML: element.outerHTML.slice(0, 1200)
          })),

        tabElements: [...document.querySelectorAll(
          '[role="tab"], [role="tablist"], [data-state], nav'
        )]
          .filter(visible)
          .map(element => ({
            tag: element.tagName,
            role: element.getAttribute('role'),
            text: element.innerText.trim().slice(0, 1000),
            html: element.outerHTML.slice(0, 3000)
          }))
      };
    });

    fs.mkdirSync('test-results', { recursive: true });

    fs.writeFileSync(
      'test-results/product-tab-diagnostic.json',
      JSON.stringify(result, null, 2)
    );

    console.log(JSON.stringify(result, null, 2));
    console.log('\nDiagnostic only. No fields filled or saved.');

    await context.close();
  } finally {
    await browser.close();
  }
})();
