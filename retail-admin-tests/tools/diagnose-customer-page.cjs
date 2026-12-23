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

    await page.waitForTimeout(2500);

    console.log('\n========== PAGE STATE ==========');
    console.log('URL:', page.url());
    console.log('TITLE:', await page.title());

    console.log('\n========== HEADINGS ==========');
    console.log(JSON.stringify(
      await page.locator('h1,h2,h3').allTextContents(),
      null,
      2
    ));

    console.log('\n========== VISIBLE CONTROLS ==========');
    console.log(JSON.stringify(
      await page.evaluate(() => {
        const visible = el => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return r.width > 0 && r.height > 0 &&
            s.display !== 'none' && s.visibility !== 'hidden';
        };

        return [...document.querySelectorAll(
          'button,a,[role="tab"],[role="button"],input,select,textarea'
        )].filter(visible).map(el => ({
          tag: el.tagName,
          role: el.getAttribute('role'),
          text: (el.innerText || el.value || '').trim(),
          ariaLabel: el.getAttribute('aria-label'),
          href: el.getAttribute('href')
        }));
      }),
      null,
      2
    ));

    console.log('\n========== PAGE TEXT ==========');
    console.log((await page.locator('body').innerText()).slice(0, 7000));

  } finally {
    await context.close();
    await browser.close();
  }
})();
