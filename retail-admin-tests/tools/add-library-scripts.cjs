const fs = require('node:fs');

const file = 'package.json';
const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));

pkg.scripts = pkg.scripts || {};

pkg.scripts['library:smoke'] = 'node tools/library-smoke.cjs';
pkg.scripts['library:codegen'] = 'playwright codegen https://uatretailadmin.posapt.au/login';
pkg.scripts['library:install:chromium'] = 'playwright install chromium';
pkg.scripts['library:install:all'] = 'playwright install chromium firefox webkit';

fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');

console.log('Playwright Library scripts added. Existing scripts preserved.');
