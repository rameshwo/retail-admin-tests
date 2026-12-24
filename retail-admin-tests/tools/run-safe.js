const { spawnSync } = require('child_process');

const mode = process.argv[2] || 'all';

const env = {
  ...process.env,
  BASE_URL: process.env.BASE_URL || 'https://uatretailadmin.posapt.au',
  API_URL: process.env.API_URL || 'https://uatretailadmin.posapt.au',
  ALLOW_PRODUCT_MUTATIONS: 'false',
  RUN_PRODUCT_LIFECYCLE: 'false',
};

const apiFiles = [
  'tests/api/auth.api.spec.ts',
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
];

const stages = {
  check: [
    ['TypeScript validation', 'npm run check'],
  ],
  preflight: [
    ['UAT connectivity', 'node tools/preflight.js all'],
  ],
  api: [
    ['Read-only API suites', `node tools/preflight.js api && npx playwright test ${apiFiles.join(' ')} --project=api --workers=1`],
  ],
  modules: [
    ['Module API checks', 'node tools/preflight.js api && npx playwright test tests/modules --project=api --workers=1'],
  ],
  responsive: [
    ['Responsive checks', 'node tools/preflight.js ui && npx playwright test tests/responsive.spec.ts --project=desktop-chrome --project=laptop --project=tablet --project=mobile --workers=1'],
  ],
  a11y: [
    ['Accessibility checks', 'node tools/preflight.js ui && npx playwright test tests/a11y.spec.ts --project=desktop-chrome --workers=1'],
  ],
  gate: [
    ['Mutation safety gate', 'npx playwright test tests/api/mutation-gate.api.spec.ts --project=api --workers=1'],
  ],
  financial: [
    ['Financial reference arithmetic', 'npx playwright test tests/api/financial-invariants.api.spec.ts --project=api --workers=1'],
  ],
  browser: [
    ['Authenticated module navigation', 'node tools/preflight.js ui && npx playwright test tests/module-ui.spec.ts --project=desktop-chrome --project=tablet --project=mobile --workers=1'],
    ['Responsive browser checks', 'node tools/preflight.js ui && npx playwright test tests/responsive.spec.ts --project=desktop-chrome --project=laptop --project=tablet --project=mobile --workers=1'],
    ['Accessibility browser checks', 'node tools/preflight.js ui && npx playwright test tests/a11y.spec.ts --project=desktop-chrome --workers=1'],
  ],
};

const coreModes = ['check', 'preflight', 'api', 'modules', 'gate', 'financial'];

if (mode === 'all') {
  const selected = coreModes.flatMap(key => stages[key]);
  if (process.env.RUN_AUTHENTICATED_UI === '1') {
    if (!require('fs').existsSync('.auth/user.json')) {
      console.error('Authenticated UI requested, but .auth/user.json is missing.');
      process.exit(2);
    }
    selected.push(...stages.browser);
  }
  run(selected);
} else if (mode === 'ui' || mode === 'browser') {
  if (process.env.RUN_AUTHENTICATED_UI !== '1') {
    console.error('Browser tests are opt-in. Set RUN_AUTHENTICATED_UI=1 after validating the saved session.');
    process.exit(2);
  }
  if (!require('fs').existsSync('.auth/user.json')) {
    console.error('Missing .auth/user.json. Browser tests were not started.');
    process.exit(2);
  }
  run(stages.browser);
} else if (stages[mode]) {
  run(stages[mode]);
} else {
  console.error(`Unknown mode: ${mode}. Available modes: all, ${Object.keys(stages).join(', ')}, ui, browser.`);
  process.exit(2);
}

function run(selected) {
  const results = [];

  for (const [name, command] of selected) {
    console.log(`\n${'='.repeat(72)}\nSTAGE: ${name}\n> ${command}\n${'='.repeat(72)}`);

    const started = Date.now();
    const result = spawnSync(command, {
      shell: true,
      stdio: 'inherit',
      env,
    });

    const passed = !result.error && result.status === 0;
    results.push({
      stage: name,
      result: passed ? 'PASS' : 'FAIL',
      seconds: Math.round((Date.now() - started) / 1000),
    });

    if (!passed) {
      if (result.error) console.error(result.error.message);
      console.error(`Stopped after failed stage: ${name}`);
      break;
    }
  }

  console.log('\n================ QA SUMMARY ================');
  console.table(results);

  const passed = results.length === selected.length &&
    results.every(item => item.result === 'PASS');

  console.log(passed ? '\nQA RESULT: ALL SELECTED STAGES PASSED' : '\nQA RESULT: FAILED / INCOMPLETE');
  console.log('Product mutations: DISABLED');
  console.log('Product lifecycle: DISABLED');
  console.log('Registration tests: NOT INCLUDED');
  console.log('Automatic login/logout: NOT INCLUDED');
  console.log('Artifacts: test-results/');
  console.log('HTML report: playwright-report/');

  process.exit(passed ? 0 : 1);
}
