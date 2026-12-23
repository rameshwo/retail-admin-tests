const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    storageState: '.auth/user.json',
    ignoreHTTPSErrors: true
  });
  const page = await context.newPage();

  try {
    await page.goto('https://uatretailadmin.posapt.au/customers', {
      waitUntil: 'domcontentloaded'
    });
    await page.waitForTimeout(1000);

    console.log('BEFORE:', page.url());

    const add = page.getByRole('button', {
      name: /add customer/i
    }).first();

    console.log('Add button count:', await add.count());

    if (await add.count()) {
      await add.click();
      await page.waitForTimeout(1200);
    }

    const result = await page.evaluate(() => {
      const visible = el => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 &&
          s.display !== 'none' && s.visibility !== 'hidden';
      };

      return {
        headings: [...document.querySelectorAll('h1,h2,h3')]
          .filter(visible).map(e => e.innerText.trim()),
        visibleFields: [...document.querySelectorAll(
          'input,select,textarea,[contenteditable="true"]'
        )].filter(visible).map(e => ({
          tag: e.tagName,
          type: e.type || null,
          label: e.labels
            ? [...e.labels].map(l => l.innerText.trim()).join(' ')
            : '',
          placeholder: e.getAttribute('placeholder'),
          ariaLabel: e.getAttribute('aria-label')
        })),
        dialogs: [...document.querySelectorAll(
          '[role="dialog"],dialog'
        )].filter(visible).length,
        bodyText: document.body.innerText.slice(-5000)
      };
    });

    console.log('AFTER:', page.url());
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await context.close();
    await browser.close();
  }
})();
