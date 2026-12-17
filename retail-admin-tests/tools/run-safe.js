require('dotenv/config');
const { spawnSync } = require('child_process');

const mode = process.argv[2] || 'all';
const apiFiles = [
  'tests/api/auth.api.spec.ts',
  'tests/api/registration.api.spec.ts',
  'tests/api/discover.api.spec.ts',
  'tests/api/form-data.api.spec.ts',
  'tests/api/missing-detail.api.spec.ts',
  'tests/api/modules-deep.api.spec.ts',
  'tests/api/product.api.spec.ts',
  'tests/api/label-price-change.api.spec.ts',
  'tests/api/account-stock-purchasing.api.spec.ts',
  'tests/api/customer-loyalty-gift-card.api.spec.ts',
  'tests/api/promotion-business-head-office-distribution.api.spec.ts',
  'tests/api/payroll-staff-settings-device.api.spec.ts',
  'tests/modules',
];
const stages = {
  check: [['check', 'npm run check']],
  api: [['API read-only suites', `node tools/preflight.js api && npx playwright test ${apiFiles.join(' ')} --project=api`]],
  ui: [
    ['login and registration UI smoke', 'node tools/preflight.js ui && npx playwright test tests/auth.spec.ts tests/registration.ui.spec.ts --project=desktop-chrome --project=mobile'],
  ],
  responsive: [['responsive and visual checks', 'node tools/preflight.js ui && npx playwright test tests/responsive.spec.ts --project=desktop-chrome --project=laptop --project=tablet --project=mobile']],
  a11y: [['accessibility checks', 'node tools/preflight.js ui && npx playwright test tests/a11y.spec.ts --project=desktop-chrome']],
  gate: [['mutation safety gate', 'npx playwright test tests/api/mutation-gate.api.spec.ts --project=api']],
  auth: [
    ['login and registration API validation', `node tools/preflight.js api && npx playwright test tests/api/auth.api.spec.ts tests/api/registration.api.spec.ts --project=api`],
    ['automatic browser login', 'node tools/preflight.js ui && npx playwright test --project=setup'],
  ],
  financial: [['financial reference arithmetic', 'npx playwright test tests/api/financial-invariants.api.spec.ts --project=api']],
  modules: [['all module GET checks', 'node tools/preflight.js api && npx playwright test tests/modules --project=api']],
  smoke: [
    ['login and registration UI smoke', 'node tools/preflight.js ui && npx playwright test tests/auth.spec.ts tests/registration.ui.spec.ts --project=desktop-chrome --project=mobile'],
    ['responsive smoke', 'node tools/preflight.js ui && npx playwright test tests/responsive.spec.ts --project=desktop-chrome --project=mobile'],
  ],
};
if (!['all', ...Object.keys(stages)].includes(mode)) {
  console.error(`Unknown mode: ${mode}. Use all, ${Object.keys(stages).join(', ')}.`);
  process.exit(2);
}
const selected = mode === 'all'
  ? ['check', 'api', 'ui', 'responsive', 'a11y', 'gate', 'financial'].flatMap(k => stages[k])
  : stages[mode];
let failed = false;
for (const [name, command] of selected) {
  console.log(`\n=== ${name} ===\n> ${command}`);
  const result = spawnSync(command, { shell: true, stdio: 'inherit', env: process.env });
  if (result.status !== 0) failed = true;
}
console.log(failed ? '\nOne or more safe test stages failed. Review the Playwright report.' : '\nAll selected safe stages passed.');
process.exit(failed ? 1 : 0);
