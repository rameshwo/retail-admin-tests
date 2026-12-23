const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true
  });

  try {
    const context = await browser.newContext({
      storageState: '.auth/user.json'
    });

    const base = 'https://uatretailadmin.posapt.au/assets/';
    const files = [
      'model-BU3V2O3G.js',
      'model-CsL6fs1d.js'
    ];

    fs.mkdirSync('test-results', { recursive: true });

    for (const file of files) {
      const response = await context.request.get(base + file);

      if (!response.ok()) {
        console.log(file, 'HTTP', response.status());
        continue;
      }

      const source = await response.text();

      fs.writeFileSync(
        `test-results/${file}.txt`,
        source,
        'utf8'
      );

      console.log('\n========== ' + file + ' ==========');
      console.log('Size:', source.length);
      console.log('Export declaration:');
      const exportMatch = source.match(/export\s*\{[\s\S]*?\};?/);
      console.log(exportMatch ? exportMatch[0] : 'Not found');

      for (const term of [
        'function ma',
        'function ga',
        'function ba',
        'function xa',
        'function ja',
        'classification',
        'taxClassId',
        'sellingUnitId'
      ]) {
        const index = source.indexOf(term);
        if (index >= 0) {
          console.log('\n--- ' + term + ' ---');
          console.log(source.slice(
            Math.max(0, index - 500),
            Math.min(source.length, index + 2500)
          ));
        }
      }
    }

    console.log('\nSaved model chunks in test-results.');
  } finally {
    await browser.close();
  }
})();
