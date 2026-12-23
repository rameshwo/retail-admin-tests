const fs = require('fs');
const file = 'test-results/model-CsL6fs1d.js.txt';
const source = fs.readFileSync(file, 'utf8');

const names = [
  'function Ye(',
  'function Ze(',
  'function ve(',
  'function we(',
  'function ',
];

for (const name of names.slice(0, 4)) {
  const start = source.indexOf(name);

  if (start < 0) {
    console.log('\nNOT FOUND:', name);
    continue;
  }

  let end = source.indexOf('function ', start + name.length);
  if (end < 0) end = source.indexOf('const ', start + name.length);
  if (end < 0) end = source.length;

  console.log('\n\n========== ' + name + ' ==========');
  console.log(source.slice(start, end));
}

console.log('\n========== EXPORTS ==========');
console.log(source.slice(source.lastIndexOf('export{')));
