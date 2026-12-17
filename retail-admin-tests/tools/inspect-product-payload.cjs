const fs = require('fs');

const files = [
  'test-results/model-BU3V2O3G.js.txt',
  'test-results/model-CsL6fs1d.js.txt'
];

for (const file of files) {
  if (!fs.existsSync(file)) {
    console.log('Missing:', file);
    continue;
  }

  const source = fs.readFileSync(file, 'utf8');

  console.log('\n\n========== ' + file + ' ==========');
  console.log('SIZE:', source.length);

  if (file.includes('BU3')) {
    console.log(source);
    continue;
  }

  const terms = [
    'function Ye(',
    'function ',
    'const Ye=',
    'function ma(',
    'function ga(',
    'function ba(',
    'function xa(',
    'function ja('
  ];

  for (const term of terms) {
    let index = source.indexOf(term);

    if (index >= 0) {
      console.log('\n--- ' + term + ' ---');
      console.log(source.slice(
        Math.max(0, index - 150),
        Math.min(source.length, index + 6500)
      ));
    }
  }

  console.log('\n--- ALL EXPORTS ---');
  const match = source.match(/export\s*\{[\s\S]*?\};?/);
  console.log(match ? match[0] : 'No exports found');
}
