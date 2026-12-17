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
      'productApi-CUwja3hY.js',
      'editor-BK90KPNY.js',
      'EditorScreen-CBqIPsJz.js',
      'SkuTab-Bu3ORek1.js'
    ];

    const output = [];

    for (const file of files) {
      const response = await context.request.get(base + file);

      if (!response.ok()) {
        output.push({
          file,
          status: response.status(),
          error: 'Could not download chunk'
        });
        continue;
      }

      const source = await response.text();

      const snippets = [];
      const patterns = [
        /(?:ae|axios|api)\.(?:get|post|put|patch|delete)\s*\([^)]{1,500}\)/gi,
        /["'`][^"'`]{0,120}\/product[^"'`]{0,180}["'`]/gi,
        /(?:create|update|delete|save|fetch|get)[A-Za-z0-9_$]*Product[A-Za-z0-9_$]*/g
      ];

      for (const pattern of patterns) {
        let match;
        while ((match = pattern.exec(source)) !== null) {
          const start = Math.max(0, match.index - 350);
          const end = Math.min(source.length, match.index + 700);

          snippets.push({
            matched: match[0],
            context: source.slice(start, end)
          });

          if (snippets.length >= 60) break;
        }
      }

      output.push({
        file,
        status: response.status(),
        size: source.length,
        snippets
      });
    }

    fs.mkdirSync('test-results', { recursive: true });

    fs.writeFileSync(
      'test-results/product-api-chunks.json',
      JSON.stringify(output, null, 2)
    );

    for (const item of output) {
      console.log('\n========== ' + item.file + ' ==========');
      console.log('Status:', item.status);
      console.log('Size:', item.size || 'N/A');
      console.log(JSON.stringify(item.snippets || item.error, null, 2));
    }

    console.log('\nSaved: test-results/product-api-chunks.json');

  } finally {
    await browser.close();
  }
})();
