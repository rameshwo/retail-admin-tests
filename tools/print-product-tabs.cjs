const fs = require('fs');

const file = 'test-results/product-all-tabs.json';

if (!fs.existsSync(file)) {
  throw new Error('Inspection JSON not found: ' + file);
}

const results = JSON.parse(fs.readFileSync(file, 'utf8'));

for (const tab of results) {
  console.log('\n' + '='.repeat(75));
  console.log('TAB: ' + tab.tab);
  console.log('Selected: ' + (tab.selectedTab || []).join(', '));

  console.log('\nFIELDS:');

  for (const field of tab.fields || []) {
    console.log(JSON.stringify({
      tag: field.tag,
      type: field.type,
      id: field.id,
      placeholder: field.placeholder,
      ariaLabel: field.ariaLabel,
      value: field.value,
      checked: field.checked,
      options: field.options,
      label: field.parentText
    }));
  }

  console.log('\nBUTTONS:');

  for (const button of tab.buttons || []) {
    console.log(JSON.stringify(button));
  }

  console.log('\nPANEL TEXT:');

  for (const panel of tab.panels || []) {
    console.log(panel.text);
  }
}

