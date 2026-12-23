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
    await page.waitForTimeout(1200);

    const result = await page.evaluate(() => {
      const visible = el => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 &&
          s.display !== 'none' && s.visibility !== 'hidden';
      };

      return {
        url: location.href,

        headings: [...document.querySelectorAll(
          'h1,h2,h3,h4,[role="heading"]'
        )].filter(visible).map(el => ({
          tag: el.tagName,
          text: el.innerText?.trim()
        })),

        fields: [...document.querySelectorAll(
          'input,textarea,select,[role="combobox"],[role="textbox"]'
        )].filter(visible).map(el => ({
          tag: el.tagName,
          type: el.getAttribute('type'),
          name: el.getAttribute('name'),
          id: el.id,
          placeholder: el.getAttribute('placeholder'),
          ariaLabel: el.getAttribute('aria-label'),
          value: el.value,
          required: el.required,
          outerHTML: el.outerHTML.slice(0, 1200),
          parentText: el.parentElement?.innerText?.trim().slice(0, 300)
        })),

        buttons: [...document.querySelectorAll('button')]
          .filter(visible).map(el => ({
            text: el.innerText?.trim(),
            ariaLabel: el.getAttribute('aria-label'),
            title: el.getAttribute('title'),
            type: el.getAttribute('type'),
            outerHTML: el.outerHTML.slice(0, 1000)
          })),

        formContainers: [...document.querySelectorAll('form')]
          .filter(visible).map(el => ({
            action: el.action,
            method: el.method,
            text: el.innerText?.trim().slice(0, 5000),
            html: el.outerHTML.slice(0, 12000)
          })),

        pageText: document.body.innerText.slice(0, 12000)
      };
    });

    fs.mkdirSync('test-results', { recursive: true });

    fs.writeFileSync(
      'test-results/product-form-dom.json',
      JSON.stringify(result, null, 2)
    );

    console.log(JSON.stringify(result, null, 2));
    console.log('\nRead-only DOM inspection completed.');

    await context.close();
  } finally {
    await browser.close();
  }
})();
