// One command to test everything:  npm run all
require('dotenv/config');
const { spawnSync } = require('child_process');
const fs = require('fs');

const need = ['USER_EMAIL', 'USER_PASSWORD'];
const missing = need.filter(k => !process.env[k] || /your-.*-here/.test(process.env[k]));
if (missing.length) { console.error(`\nMissing in .env: ${missing.join(', ')}\nCopy .env.example to .env and fill it in.\n`); process.exit(2); }

const only = process.argv[2]; // optional: api | ui
const steps = [
  { name: 'API: login & security',       cmd: 'npx playwright test auth.api.spec.ts --project=api', group: 'api' },
  { name: 'API: discovery & Swagger',    cmd: 'npx playwright test discover.api.spec.ts swagger-smoke.api.spec.ts --project=api', group: 'api' },
  { name: 'API: product',                cmd: 'npx playwright test product.api.spec.ts --project=api', group: 'api' },
  { name: 'API: form-data',              cmd: 'npx playwright test form-data.api.spec.ts --project=api', group: 'api' },
  { name: 'API: missing-detail',         cmd: 'npx playwright test missing-detail.api.spec.ts --project=api', group: 'api' },
  { name: 'API: registration (validation + flow if REG_EMAIL set)', cmd: 'npx playwright test registration.api.spec.ts registration.flow.api.spec.ts --project=api', group: 'api' },
  { name: 'API: labels & price changes', cmd: 'npx playwright test label-price-change.api.spec.ts --project=api', group: 'api' },
  { name: 'API: account, stock & purchasing', cmd: 'npx playwright test account-stock-purchasing.api.spec.ts --project=api', group: 'api' },
  { name: 'API: customers, loyalty & gift cards', cmd: 'npx playwright test customer-loyalty-gift-card.api.spec.ts --project=api', group: 'api' },
  { name: 'API: promotion, business, head office & distribution', cmd: 'npx playwright test promotion-business-head-office-distribution.api.spec.ts --project=api', group: 'api' },
  { name: 'API: payroll, staff, settings & devices', cmd: 'npx playwright test payroll-staff-settings-device.api.spec.ts --project=api', group: 'api' },
  { name: 'API: all modules (smoke)',    cmd: 'npx playwright test modules-smoke.api.spec.ts --project=api', group: 'api' },
  { name: 'API: all modules (deep)',     cmd: 'npx playwright test modules-deep.api.spec.ts --project=api', group: 'api' },
  { name: 'API: CRUD (configured)',      cmd: 'npx playwright test crud.api.spec.ts --project=api', group: 'api' },
  { name: 'UI: login/session',           cmd: 'npx playwright test --project=setup', group: 'ui' },
  { name: 'UI: discover pages',          cmd: 'npx playwright test discover.spec.ts --project=desktop-chrome', group: 'ui' },
  { name: 'UI: all modules (desktop/tablet/mobile)', cmd: 'npx playwright test module-ui.spec.ts --project=desktop-chrome --project=tablet --project=mobile', group: 'ui' },
  { name: 'UI: registration page',       cmd: 'npx playwright test registration.ui.spec.ts --project=desktop-chrome --project=mobile', group: 'ui' },
  { name: 'UI: responsive + visual',     cmd: 'npx playwright test responsive.spec.ts --project=desktop-chrome --project=laptop --project=tablet --project=mobile', group: 'ui' },
  { name: 'UI: accessibility',           cmd: 'npx playwright test a11y.spec.ts --project=desktop-chrome', group: 'ui' },
].filter(s => !only || s.group === only);

const results = [];
for (const s of steps) {
  console.log(`\n=== ${s.name} ===`);
  const t = Date.now();
  const r = spawnSync(s.cmd, { shell: true, stdio: 'inherit' });
  results.push({ step: s.name, result: r.status === 0 ? 'PASS' : 'FAIL', seconds: Math.round((Date.now() - t) / 1000) });
  // if UI login failed, skip remaining UI steps
  if (s.name === 'UI: login/session' && r.status !== 0) {
    console.log('\nUI login failed - run `npm run auth:manual` then re-run `npm run all ui`. Skipping other UI steps.');
    break;
  }
}

console.log('\n================ SUMMARY ================');
console.table(results);
if (fs.existsSync('module-report.json')) console.log('Module endpoint report: module-report.json');
const failed = results.filter(r => r.result === 'FAIL').length;
console.log(failed ? `${failed} step(s) failed. Open the report: npm run report` : 'All steps passed.');
process.exit(failed ? 1 : 0);
