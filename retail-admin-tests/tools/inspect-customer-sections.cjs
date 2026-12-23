const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true
  });

  const context = await browser.newContext({
    storageState: '.auth/user.json',
    ignoreHTTPSErrors: true
  });

  const page = await context.newPage();

  try {
    await page.goto('https://uatretailadmin.posapt.au/customers/new', {
      waitUntil: 'domcontentloaded'
    });

    await page.getByRole('heading', {
      name: 'Add customer'
    }).waitFor({ state: 'visible', timeout: 15000 });

    for (const section of ['Details', 'Address', 'Marketing']) {
      console.log(`\n========== ${section.toUpperCase()} ==========`);

      const tab = page.getByRole('tab', {
        name: section,
        exact: true
      });

      await tab.click();
      await page.waitForTimeout(500);

      const result = await page.evaluate(() => {
        const visible = el => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return r.width > 0 && r.height > 0 &&
            s.display !== 'none' && s.visibility !== 'hidden';
        };

        return [...document.querySelectorAll(
          'input,select,textarea,[contenteditable="true"]'
        )].filter(visible).map(el => {
          const wrapper = el.closest(
            '[class*="field"],[class*="Field"],[class*="form"]'
          );

          return {
            tag: el.tagName,
            type: el.type || null,
            name: el.getAttribute('name'),
            id: el.id || null,
            label: el.labels
              ? [...el.labels].map(l => l.innerText.trim()).join(' ')
              : '',
            placeholder: el.getAttribute('placeholder'),
            ariaLabel: el.getAttribute('aria-label'),
            required: el.required === true ||
              el.getAttribute('aria-required') === 'true',
            checked: el.type === 'checkbox' ||
              el.type === 'radio' ? el.checked : undefined,
            options: el.tagName === 'SELECT'
              ? [...el.options].map(o => ({
                  text: o.text.trim(),
                  value: o.value
                }))
              : undefined,
            nearbyText: wrapper
              ? wrapper.innerText.trim().slice(0, 250)
              : ''
          };
        });
      });

      console.log(JSON.stringify(result, null, 2));
    }

    console.log('\nInspection complete. No form was submitted.');
  } finally {
    await context.close();
    await browser.close();
  }
})();
