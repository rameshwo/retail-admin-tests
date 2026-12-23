const { chromium } = require('@playwright/test');

const routes = [
  ['Overview', '/'],
  ['Sales', '/sales'],
  ['Products', '/products'],
  ['Inventory', '/inventory'],
  ['Labels', '/labels'],
  ['Price changes', '/price-changes'],
  ['Suppliers', '/suppliers'],
  ['Customers', '/customers'],
  ['Loyalty and gift cards', '/loyalty'],
  ['Promotions', '/promotions'],
  ['Reports', '/reports'],
  ['Head office', '/head-office'],
  ['Integrations', '/integrations'],
  ['Payroll', '/payroll'],
  ['Migration', '/migration'],
  ['Staff', '/staffs'],
  ['Settings', '/settings']
];

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    storageState: '.auth/user.json',
    ignoreHTTPSErrors: true
  });
  const page = await context.newPage();

  try {
    for (const [name, route] of routes) {
      console.log(`\n========== ${name.toUpperCase()} (${route}) ==========`);

      await page.goto(`https://uatretailadmin.posapt.au${route}`, {
        waitUntil: 'domcontentloaded'
      });
      await page.waitForTimeout(1200);

      if (/\/login(?:\/|$|\?)/i.test(page.url())) {
        console.log('AUTHENTICATION REQUIRED:', page.url());
        continue;
      }

      const details = await page.evaluate(() => {
        const visible = el => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return r.width > 0 && r.height > 0 &&
            s.visibility !== 'hidden' && s.display !== 'none';
        };

        const describe = el => ({
          tag: el.tagName,
          type: el.getAttribute('type'),
          text: (el.innerText || '').trim().slice(0, 100),
          label: el.labels ? [...el.labels].map(x => x.innerText.trim()).join(' ') : '',
          placeholder: el.getAttribute('placeholder'),
          name: el.getAttribute('name'),
          required: el.required === true,
          disabled: el.disabled === true,
          ariaLabel: el.getAttribute('aria-label')
        });

        return {
          headings: [...document.querySelectorAll('h1,h2,h3')]
            .filter(visible).map(x => x.innerText.trim()),
          buttons: [...document.querySelectorAll('button,[role="button"]')]
            .filter(visible).map(describe),
          fields: [...document.querySelectorAll('input,select,textarea,[contenteditable="true"]')]
            .filter(visible).map(describe),
          forms: [...document.querySelectorAll('form,[role="dialog"]')]
            .filter(visible).length,
          actionLinks: [...document.querySelectorAll('a')]
            .filter(visible)
            .map(x => x.innerText.trim())
            .filter(x => /add|create|new|save|submit|edit/i.test(x))
        };
      });

      console.log(JSON.stringify({
        currentUrl: page.url(),
        ...details
      }, null, 2));
    }
  } finally {
    await context.close();
    await browser.close();
  }
})();
