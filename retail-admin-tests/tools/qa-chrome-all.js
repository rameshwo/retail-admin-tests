const { spawnSync } = require('child_process');

function run(label, command, args) {
  console.log(`\n=== ${label} ===`);
  const result = spawnSync(command, args, { stdio: 'inherit', shell: process.platform === 'win32', env: process.env });
  if (result.error) { console.error(result.error.message); return false; }
  return result.status === 0;
}

const stages = [
  ['TypeScript check', 'npm', ['run', 'check']],
  ['Read-only UI audit in Google Chrome', 'npx', ['playwright', 'test', '--project=desktop-chrome']],
];
for (const [label, command, args] of stages) {
  if (!run(label, command, args)) {
    console.error(`\nQA STOPPED at: ${label}`);
    process.exit(1);
  }
}
console.log('\nChrome QA stages completed successfully. Review the HTML report for individual test results.');
