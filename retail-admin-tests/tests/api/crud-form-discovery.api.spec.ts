import { test } from '@playwright/test';
import { createSession, disposeSession, Session } from './api-helpers';

let s: Session;

const endpoints = [
  '/api/form-data/brand',
  '/api/form-data/category',
  '/api/form-data/customer',
  '/api/form-data/supplier',
  '/api/form-data/promotion'
];

test.beforeAll(async () => {
  s = await createSession();
});

test.afterAll(async () => {
  await disposeSession(s);
});

test('inspect CRUD form schemas (GET only)', async () => {
  for (const endpoint of endpoints) {
    const response = await s.ctx.get(endpoint);

    console.log('\n========== ' + endpoint + ' ==========');
    console.log('HTTP:', response.status());

    if (!response.ok()) {
      console.log((await response.text()).slice(0, 500));
      continue;
    }

    const body: any = await response.json();

    if (!body || typeof body !== 'object') {
      console.log(body);
      continue;
    }

    for (const [key, value] of Object.entries(body)) {
      if (Array.isArray(value)) {
        console.log('\n' + key + ': array (' + value.length + ')');
        console.log(JSON.stringify(value.slice(0, 15), null, 2));
      } else if (value && typeof value === 'object') {
        console.log('\n' + key + ': object');
        console.log(JSON.stringify(value, null, 2).slice(0, 1500));
      } else {
        console.log(key + ':', value);
      }
    }
  }
});
