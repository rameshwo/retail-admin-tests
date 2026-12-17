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

    const page = await context.newPage();

    await page.goto('https://uatretailadmin.posapt.au/products/new', {
      waitUntil: 'domcontentloaded'
    });

    await page.waitForTimeout(2000);

    const scripts = await page.locator('script[src]').evaluateAll(
      nodes => nodes.map(node => node.src)
    );

    const results = {
      scripts: [],
      productContexts: [],
      apiPaths: [],
      sourceMaps: []
    };

    for (const url of scripts) {
      const response = await context.request.get(url);
      if (!response.ok()) continue;

      const source = await response.text();

      results.scripts.push({
        url,
        status: response.status(),
        size: source.length
      });

      // Extract API-looking paths.
      const apiRegex = /["'`]([^"'`]*\/api\/[^"'`]{1,200})["'`]/g;
      let match;

      while ((match = apiRegex.exec(source)) !== null) {
        results.apiPaths.push(match[1]);
      }

      // Extract source map reference.
      const mapMatch = source.match(/sourceMappingURL=([^\s*]+)/);
      if (mapMatch) {
        results.sourceMaps.push(mapMatch[1]);
      }

      // Extract surrounding code for Product-related strings.
      const productRegex = /product/gi;
      let count = 0;

      while ((match = productRegex.exec(source)) !== null) {
        const start = Math.max(0, match.index - 350);
        const end = Math.min(source.length, match.index + 550);

        results.productContexts.push({
          offset: match.index,
          context: source.slice(start, end)
        });

        count++;
        if (count >= 60) break;
      }
    }

    results.apiPaths = [...new Set(results.apiPaths)];

    fs.mkdirSync('test-results', { recursive: true });

    fs.writeFileSync(
      'test-results/product-bundle-analysis.json',
      JSON.stringify(results, null, 2)
    );

    console.log('Scripts:', JSON.stringify(results.scripts, null, 2));
    console.log('\nAPI paths:');
    console.log(JSON.stringify(results.apiPaths, null, 2));
    console.log('\nSource maps:');
    console.log(JSON.stringify(results.sourceMaps, null, 2));
    console.log('\nProduct code contexts:');
    console.log(JSON.stringify(results.productContexts, null, 2));
    console.log('\nSaved test-results/product-bundle-analysis.json');

  } finally {
    await browser.close();
  }
})();
