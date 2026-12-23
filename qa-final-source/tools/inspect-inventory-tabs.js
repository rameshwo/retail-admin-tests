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
    page.setDefaultTimeout(12000);

    const result = {
      url: 'https://uatretailadmin.posapt.au/inventory',
      sections: [],
      adjustmentForm: null,
      inspectionOnly: true
    };

    await page.goto(result.url, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Inventory' }).waitFor();

    async function inspectCurrentView() {
      return await page.evaluate(() => {
        const visible = el => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return r.width > 0 && r.height > 0 &&
            s.display !== 'none' && s.visibility !== 'hidden';
        };

        const controls = Array.from(document.querySelectorAll(
          'input,select,textarea,[role="combobox"],[role="checkbox"],[role="radio"]'
        )).filter(visible).map(el => ({
          tag: el.tagName.toLowerCase(),
          type: el.getAttribute('type'),
          name: el.getAttribute('name'),
          id: el.id || null,
          placeholder: el.getAttribute('placeholder'),
          ariaLabel: el.getAttribute('aria-label'),
          required: el.required === true,
          labels: el.labels
            ? Array.from(el.labels).map(x => x.innerText.trim())
            : [],
          options: el.tagName === 'SELECT'
            ? Array.from(el.options).map(o => ({
                text: o.text.trim(),
                value: o.value
              }))
            : []
        }));

        const buttons = Array.from(document.querySelectorAll(
          'button,[role="button"]'
        )).filter(visible).map(el => ({
          text: el.innerText.trim(),
          ariaLabel: el.getAttribute('aria-label'),
          title: el.getAttribute('title'),
          disabled: el.disabled === true
        }));

        const headings = Array.from(document.querySelectorAll(
          'h1,h2,h3,[role="heading"]'
        )).filter(visible).map(el => el.innerText.trim());

        const tables = Array.from(document.querySelectorAll(
          'table,[role="grid"],[role="table"]'
        )).filter(visible).map(el => el.innerText.trim().slice(0, 4000));

        return {
          headings,
          controls,
          buttons,
          tables,
          pageText: document.body.innerText.slice(0, 8000)
        };
      });
    }

    const tabs = [
      'Stock adjustments',
      'Stock history',
      'Transfers',
      'Stocktakes',
      'Recalls',
      'Replenishment',
      'Stock levels'
    ];

    fs.mkdirSync('test-results', { recursive: true });

    for (const tabName of tabs) {
      const tab = page.getByRole('tab', { name: tabName, exact: true });

      if (await tab.count() !== 1) {
        result.sections.push({
          name: tabName,
          status: 'NOT_VERIFIED',
          reason: 'Expected exactly one matching tab'
        });
        continue;
      }

      await tab.click();
      await page.waitForTimeout(700);

      const view = await inspectCurrentView();

      result.sections.push({
        name: tabName,
        status: 'INSPECTED',
        ...view
      });

      const safeName = tabName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

      await page.screenshot({
        path: `test-results/inventory-${safeName}.png`,
        fullPage: true
      });
    }

    // Return to Stock adjustments and open its form for inspection only.
    await page.getByRole('tab', {
      name: 'Stock adjustments',
      exact: true
    }).click();

    const newAdjustment = page.getByRole('button', {
      name: 'New adjustment',
      exact: true
    });

    if (await newAdjustment.count() === 1 &&
        await newAdjustment.isVisible()) {
      await newAdjustment.click();
      await page.waitForTimeout(700);

      result.adjustmentForm = await inspectCurrentView();

      await page.screenshot({
        path: 'test-results/inventory-new-adjustment-form.png',
        fullPage: true
      });
    } else {
      result.adjustmentForm = {
        status: 'NOT_OPENED',
        reason: 'New adjustment control was not uniquely identifiable'
      };
    }

    fs.writeFileSync(
      'test-results/inventory-all-sections.json',
      JSON.stringify(result, null, 2)
    );

    console.log(JSON.stringify(result, null, 2));
    console.log('\nSaved: test-results/inventory-all-sections.json');
    console.log('Screenshots saved in test-results.');

    await context.close();
  } catch (error) {
    console.error('INSPECTION FAILED:', error);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
