require('dotenv/config');
const { request } = require('@playwright/test');

async function probe(name, url) {
  const ctx = await request.newContext({ ignoreHTTPSErrors: true, timeout: 10000 });
  try {
    const response = await ctx.get(url);
    console.log(`${name} reachable (HTTP ${response.status()}).`);
  } catch (error) {
    console.error(`${name} is unreachable from this machine (${error.name}). Check network/VPN/DNS and try again.`);
    process.exitCode = 1;
  } finally {
    await ctx.dispose();
  }
}

(async () => {
  const target = process.argv[2];
  if (target === 'api' || target === 'all')
    await probe('UAT API', `${process.env.API_URL || 'https://uatretailadmin.posapt.au'}/api/form-data/product`);
  if (target === 'ui' || target === 'all')
    await probe('UAT admin', `${process.env.BASE_URL || 'https://uatretailadmin.posapt.au'}/login`);
  if (!['api', 'ui', 'all'].includes(target)) {
    console.error('Usage: node tools/preflight.js api|ui|all');
    process.exitCode = 2;
  }
})();
