const { chromium } = require('@playwright/test');

const routes = [
  ['Products', '/products'],
  ['Suppliers', '/suppliers'],
  ['Customers', '/customers'],
  ['Promotions', '/promotions'],
  ['Loyalty', '/loyalty'],
  ['Payroll', '/payroll'],
  ['Staff', '/staffs']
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
      console.log(`\n========== ${name.toUpperCase()} ==========`);

      await page.goto(`https://uatretailadmin.posapt.au${route}`, {
        waitUntil: 'domcontentloaded'
      });
      await page.waitForTimeout(900);

      const add = page.getByRole('button', {
        name: /^\s*(\+\s*)?(add|create|new)\b/i
      }).first();

      if (!(await add.count()) || !(await add.isVisible())) {
        console.log('No visible Add/Create/New button found.');
        continue;
      }

      console.log('Opening:', await add.innerText().catch(() => 'Add control'));
      await add.click();
      await page.waitForTimeout(500);

      const result = await page.evaluate(() => {
        const visible = el => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return r.width > 0 && r.height > 0 &&
            s.display !== 'none' && s.visibility !== 'hidden';
        };

        const describe = el => ({
          tag: el.tagName,
          type: el.getAttribute('type'),
          label: el.labels
            ? [...el.labels].map(x => x.innerText.trim()).join(' ')
            : '',
          placeholder: el.getAttribute('placeholder'),
          ariaLabel: el.getAttribute('aria-label'),
          value: el.value ?? null,
          required: el.required === true,
          disabled: el.disabled === true,
          options: el.tagName === 'SELECT'
            ? [...el.options].map(o => ({
                text: o.text.trim(),
                value: o.value
              }))
            : undefined
        });

        const dialogs = [...document.querySelectorAll(
          '[role="dialog"], dialog, form'
        )].filter(visible);

        const scope = dialogs.length
          ? dialogs[dialogs.length - 1]
          : document;

        return {
          headings: [...scope.querySelectorAll('h1,h2,h3')]
            .filter(visible).map(x => x.innerText.trim()),
          fields: [...scope.querySelectorAll(
            'input,select,textarea,[contenteditable="true"]'
          )].filter(visible).map(describe),
          buttons: [...scope.querySelectorAll('button,[role="button"]')]
            .filter(visible)
            .map(b => ({
              text: (b.innerText || '').trim(),
              ariaLabel: b.getAttribute('aria-label'),
              disabled: b.disabled === true
            })),
          dialogs: dialogs.length
        };
      });

      console.log(JSON.stringify(result, null, 2));

      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);
    }
  } finally {
    await context.close();
    await browser.close();
  }
})();
