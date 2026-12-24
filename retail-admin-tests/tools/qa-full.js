const { spawnSync } = require('child_process');

const env = {
  ...process.env,
  BASE_URL: process.env.BASE_URL || 'https://uatretailadmin.posapt.au',
  API_URL: process.env.API_URL || 'https://uatretailadmin.posapt.au',
  ALLOW_PRODUCT_MUTATIONS: 'false',
  RUN_PRODUCT_LIFECYCLE: 'false',
};

console.log('\nPOSAPT SAFE QA');
console.log('Target: ' + env.BASE_URL);
console.log('Product mutations: DISABLED');
console.log('Registration: EXCLUDED');
console.log('Automatic login/logout: EXCLUDED');

const result = spawnSync(
  'node',
  ['tools/run-safe.js', 'all'],
  {
    shell: true,
    stdio: 'inherit',
    env,
  }
);

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

if (result.status !== 0) {
  console.error('\nPOSAPT SAFE QA FAILED.');
  process.exit(result.status || 1);
}

console.log('\nPOSAPT SAFE QA COMPLETED.');
console.log('Browser UI tests are opt-in and were not automatically started.');
