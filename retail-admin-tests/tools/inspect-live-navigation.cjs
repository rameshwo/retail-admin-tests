const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const context = await browser.newContext({
    storageState: '.auth/user.json',
    ignoreHTTPSErrors: true
  });

  const page = await context.newPage();

  try {
    await page.goto('https://uatretailadmin.posapt.au', {
      waitUntil: 'domcontentloaded'
    });
    await page.waitForTimeout(3000);

    console.log('\n========== CURRENT PAGE ==========');
    console.log('URL:', page.url());
    console.log('TITLE:', await page.title());

    console.log('\n========== NAVIGATION ELEMENTS ==========');
    const navigation = await page.locator(
      'nav a, nav button, aside a, aside button, [role="navigation"] a, [role="navigation"] button'
    ).evaluateAll(elements => elements.map(el => ({
      tag: el.tagName,
      text: (el.innerText || el.getAttribute('aria-label') || '').trim(),
      href: el.getAttribute('href'),
      ariaLabel: el.getAttribute('aria-label')
    })).filter(x => x.text || x.href));

    console.log(JSON.stringify(navigation, null, 2));

    console.log('\n========== ALL VISIBLE BUTTONS ==========');
    const buttons = await page.locator('button:visible, [role="button"]:visible')
      .evaluateAll(elements => elements.map(el => ({
        tag: el.tagName,
        text: (el.innerText || '').trim(),
        ariaLabel: el.getAttribute('aria-label'),
        title: el.getAttribute('title')
      })));

    console.log(JSON.stringify(buttons, null, 2));

    console.log('\n========== PAGE HEADINGS ==========');
    console.log(await page.locator('h1, h2').allTextContents());

  } finally {
    await context.close();
    await browser.close();
  }
})();
