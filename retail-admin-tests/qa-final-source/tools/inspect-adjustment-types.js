const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({
      storageState: '.auth/user.json'
    });

    const page = await context.newPage();
    const results = [];

    page.setDefaultTimeout(10000);

    const actions = [
      'Add stock',
      'Remove stock',
      'Change status',
      'Change batch'
    ];

    for (const action of actions) {
      console.log(`\nInspecting: ${action}`);

      await page.goto('https://uatretailadmin.posapt.au/inventory', {
        waitUntil: 'domcontentloaded'
      });

      await page.getByRole('heading', {
        name: 'Inventory'
      }).waitFor({ state: 'visible' });

      const stockAdjustmentsTab = page.getByRole('tab', {
        name: 'Stock adjustments',
        exact: true
      });

      if (await stockAdjustmentsTab.count()) {
        await stockAdjustmentsTab.click();
      }

      const newAdjustment = page.getByRole('button', {
        name: /new adjustment/i
      });

      if (!(await newAdjustment.count())) {
        throw new Error(
          'New adjustment button not found. Current URL: ' + page.url()
        );
      }

      await newAdjustment.first().click();

      const actionSelect = page.getByLabel('What are you doing?', {
        exact: true
      });

      await actionSelect.waitFor({ state: 'visible' });
      await actionSelect.selectOption({ label: action });

      await page.waitForTimeout(500);

      const controls = await page.locator(
        'input, select, textarea, button'
      ).evaluateAll(elements => elements.map(el => ({
        tag: el.tagName.toLowerCase(),
        type: el.getAttribute('type'),
        text: (el.innerText || '').trim(),
        placeholder: el.getAttribute('placeholder'),
        ariaLabel: el.getAttribute('aria-label'),
        labels: el.labels
          ? Array.from(el.labels).map(label => label.innerText.trim())
          : [],
        required: el.required,
        disabled: el.disabled,
        options: el.tagName === 'SELECT'
          ? Array.from(el.options).map(option => ({
              text: option.text,
              value: option.value
            }))
          : []
      })));

      results.push({
        action,
        url: page.url(),
        headings: await page.locator('h1,h2,h3').allTextContents(),
        controls,
        pageText: await page.locator('body').innerText()
      });

      await page.screenshot({
        path: `test-results/adjustment-${action.toLowerCase().replace(/\s+/g, '-')}.png`,
        fullPage: true
      });
    }

    fs.mkdirSync('test-results', { recursive: true });

    fs.writeFileSync(
      'test-results/inventory-adjustment-types.json',
      JSON.stringify(results, null, 2)
    );

    console.log('\n===== ADJUSTMENT INSPECTION RESULTS =====');
    console.log(JSON.stringify(results, null, 2));
    console.log('\nSaved: test-results/inventory-adjustment-types.json');

  } catch (error) {
    console.error('\nINSPECTION ERROR:', error.message);
    console.error('Current URL:', 'Check the last page navigation in the browser log.');
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
