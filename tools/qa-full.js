const { spawnSync } = require('child_process');

const env = {
  ...process.env,
BASE_URL: 'https://uatretailadmin.posapt.au',
API_URL: 'https://uatrposapi.posapt.au',
  ALLOW_PRODUCT_MUTATIONS: 'false',
  RUN_PRODUCT_LIFECYCLE: 'false'
};

const stages = [
  {
    name: 'TypeScript validation',
    command: 'npm',
    args: ['run', 'check']
  },
  {
    name: 'UAT connectivity preflight',
    command: 'node',
    args: ['tools/preflight.js', 'all']
  },
  {
    name: 'Read-only API, form-data and all module checks',
    command: 'node',
    args: ['tools/run-safe.js', 'api']
  },
  {
    name: 'Authenticated browser login',
    command: 'npx',
    args: ['playwright', 'test', '--project=setup']
  },
  {
    name: 'Login and registration UI',
    command: 'npx',
    args: [
      'playwright', 'test',
      'tests/auth.spec.ts',
      'tests/registration.ui.spec.ts',
      '--project=desktop-chrome',
      '--project=mobile'
    ]
  },
  {
    name: 'Application page discovery',
    command: 'npx',
    args: [
      'playwright', 'test',
      'tests/discover.spec.ts',
      '--project=desktop-chrome'
    ]
  },
  {
    name: 'Module navigation UI - desktop, tablet and mobile',
    command: 'npx',
    args: [
      'playwright', 'test',
      'tests/module-ui.spec.ts',
      '--project=desktop-chrome',
      '--project=tablet',
      '--project=mobile'
    ]
  },
  {
    name: 'Responsive UI - desktop, laptop, tablet and mobile',
    command: 'npx',
    args: [
      'playwright', 'test',
      'tests/responsive.spec.ts',
      '--project=desktop-chrome',
      '--project=laptop',
      '--project=tablet',
      '--project=mobile'
    ]
  },
  {
    name: 'Accessibility checks',
    command: 'npx',
    args: [
      'playwright', 'test',
      'tests/a11y.spec.ts',
      '--project=desktop-chrome'
    ]
  }
];

const results = [];

for (const stage of stages) {
  console.log('\n' + '='.repeat(76));
  console.log('STAGE: ' + stage.name);
  console.log('='.repeat(76));

  const started = Date.now();
  const result = spawnSync(stage.command, stage.args, {
    shell: true,
    stdio: 'inherit',
    env
  });

  const passed = !result.error && result.status === 0;

  results.push({
    stage: stage.name,
    result: passed ? 'PASS' : 'FAIL',
    seconds: Math.round((Date.now() - started) / 1000)
  });

  if (!passed) {
    console.error('\nQA stopped: this stage failed.');
    if (result.error) console.error(result.error.message);
    break;
  }
}

console.log('\n================ FULL QA SUMMARY ================');
console.table(results);

const failed = results.some(item => item.result === 'FAIL');
const incomplete = results.length !== stages.length;

if (failed || incomplete) {
  console.error('\nQA RESULT: FAILED / INCOMPLETE');
  process.exit(1);
}

console.log('\nQA RESULT: ALL CONFIGURED STAGES PASSED');
console.log('Target: https://uatretailadmin.posapt.au');
console.log('Product mutations: DISABLED');
console.log('Playwright artifacts: test-results/');
console.log('HTML report: playwright-report/');

