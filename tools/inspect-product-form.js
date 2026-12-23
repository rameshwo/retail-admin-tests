const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const results = {
    url: '',
    pageTitle: '',
    beforeOpeningForm: {},
    afterOpeningForm: {},
    inspectionOnly: true
  };

  try {
    const context = await browser.newContext({
      storageState: '.auth/user.json',
      ignoreHTTPSErrors: true
    });

    const page = await context.newPage();
    page.setDefaultTimeout(15000);

    await page.goto('https://uatretailadmin.posapt.au/products', {
      waitUntil: 'domcontentloaded'
    });

    await page.waitForTimeout(2000);

    results.url = page.url();
    results.pageTitle = await page.title();

    async function inspect() {
      const controls = await page.locator(
        'input, textarea, select, [role="combobox"], [role="checkbox"], [role="radio"]'
      ).evaluateAll(elements => elements.map(el => {
        const labels = el.labels
          ? Array.from(el.labels).map(x => x.innerText.trim()).filter(Boolean)
          : [];

        return {
          tag: el.tagName.toLowerCase(),
          type: el.getAttribute('type'),
          name: el.getAttribute('name'),
          id: el.id || null,
          label: labels.join(' / '),
          ariaLabel: el.getAttribute('aria-label'),
          placeholder: el.getAttribute('placeholder'),
          required: el.required || el.getAttribute('aria-required') === 'true',
          role: el.getAttribute('role'),
          options: el.tagName === 'SELECT'
            ? Array.from(el.options).map(o => ({
                label: o.text.trim(),
                value: o.value
              }))
            : []
        };
      }));

      const buttons = await page.locator(
        'button, a, [role="button"], [role="tab"]'
      ).evaluateAll(elements => elements
        .filter(el => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        })
        .map(el => ({
          tag: el.tagName.toLowerCase(),
          text: (el.innerText || '').trim(),
          ariaLabel: el.getAttribute('aria-label'),
          title: el.getAttribute('title'),
          role: el.getAttribute('role')
        }))
      );

      const headings = await page.locator(
        'h1, h2, h3, [role="heading"], [role="tab"]'
      ).allTextContents();

      return { controls, buttons, headings };
    }

    results.beforeOpeningForm = await inspect();

    const candidates = page.locator(
      'button, a, [role="button"]'
    ).filter({ hasText: /^\s*(\+\s*)?(add|create|new)\s+(product)?\s*$/i });

    const visibleCandidates = [];

    for (let i = 0; i < await candidates.count(); i++) {
      const item = candidates.nth(i);
      if (await item.isVisible().catch(() => false)) {
        visibleCandidates.push(item);
      }
    }

    results.addControlCount = visibleCandidates.length;

    if (visibleCandidates.length === 1) {
      await visibleCandidates[0].click();
      await page.waitForTimeout(1500);
      results.afterOpeningForm = await inspect();
      results.formOpened = true;
    } else {
      results.afterOpeningForm = {
        note: 'Form not opened automatically because there was not exactly one identifiable Add/Create Product control.'
      };
      results.formOpened = false;
    }

    results.finalUrl = page.url();

    fs.writeFileSync(
      'test-results/product-form-inventory.json',
      JSON.stringify(results, null, 2)
    );

    console.log(JSON.stringify(results, null, 2));
    console.log('\nSaved: test-results/product-form-inventory.json');

    await context.close();
  } catch (error) {
    console.error('INSPECTION ERROR:', error);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
