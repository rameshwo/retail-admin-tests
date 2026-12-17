const { spawnSync } = require('child_process');

function runStage(name, command, args) {
  console.log('\n' + '='.repeat(72));
  console.log('STAGE: ' + name);
  console.log('='.repeat(72));

  const result = spawnSync(command, args, {
    stdio: 'inherit',
    shell: true,
    env: process.env
  });

  if (result.error) {
    console.error(result.error.message);
    return false;
  }

  if (result.status !== 0) {
    console.error(`FAILED: ${name} (exit code ${result.status})`);
    return false;
  }

  console.log(`PASSED: ${name}`);
  return true;
}

const stages = [
  {
    name: 'TypeScript validation',
    command: 'npm',
    args: ['run', 'check']
  },
  {
    name: 'UAT UI and API connectivity',
    command: 'node',
    args: ['tools/preflight.js', 'all']
  },
  {
    name: 'Complete selected Chrome UI and read-only API suites',
    command: 'npx',
    args: [
      'playwright', 'test',

      'tests/auth.setup.ts',
      'tests/auth.spec.ts',
      'tests/registration.ui.spec.ts',
      'tests/discover.spec.ts',
      'tests/module-ui.spec.ts',
      'tests/a11y.spec.ts',
      'tests/responsive.spec.ts',

      'tests/modules',

      '--project=setup',
      '--project=desktop-chrome',
      '--project=api'
    ]
  }
];

const results = [];

for (const stage of stages) {
  const passed = runStage(stage.name, stage.command, stage.args);
  results.push({ stage: stage.name, result: passed ? 'PASS' : 'FAIL' });

  if (!passed) {
    console.error('\nQA STOPPED. Fix the failed stage before continuing.');
    break;
  }
}

console.log('\n================ FINAL QA SUMMARY ================');
console.table(results);

const failed = results.some(item => item.result === 'FAIL');
const incomplete = results.length !== stages.length;

if (failed || incomplete) {
  console.error('\nQA RESULT: FAILED / INCOMPLETE');
  process.exit(1);
}

console.log('\nQA RESULT: ALL CONFIGURED STAGES PASSED');
