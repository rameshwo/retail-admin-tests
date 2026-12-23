import { test } from '@playwright/test';
import { createSession, disposeSession, Session } from './api-helpers';

let s: Session;

const endpoints = [
  '/api/brand',
  '/api/category',
  '/api/customer',
  '/api/supplier',
  '/api/promotion',
  '/api/role'
];

test.beforeAll(async () => { s = await createSession(); });
test.afterAll(async () => { await disposeSession(s); });

test('inspect API allowed methods without mutations', async () => {
  for (const endpoint of endpoints) {
    for (const method of ['OPTIONS', 'HEAD']) {
      const response = await s.ctx.fetch(endpoint, { method });
      console.log('\n' + endpoint + ' [' + method + ']');
      console.log('HTTP:', response.status());
      console.log('Allow:', response.headers()['allow'] || '(not provided)');
      console.log('Content-Type:', response.headers()['content-type'] || '(none)');
    }
  }
});
