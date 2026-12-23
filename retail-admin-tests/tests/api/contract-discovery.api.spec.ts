import { test } from '@playwright/test';
import { createSession, disposeSession, Session } from './api-helpers';

let s: Session;

const endpoints = [
  '/api/brand',
  '/api/category',
  '/api/customer',
  '/api/supplier',
  '/api/promotion',
  '/api/role',
  '/api/user',
  '/api/users'
];

function describeShape(value: any, depth = 0): any {
  if (value === null) return 'null';

  if (Array.isArray(value)) {
    return {
      type: 'array',
      count: value.length,
      sample: value.length > 0 && depth < 3
        ? describeShape(value[0], depth + 1)
        : undefined
    };
  }

  if (typeof value === 'object') {
    if (depth >= 3) return 'object';

    return Object.fromEntries(
      Object.entries(value)
        .slice(0, 40)
        .map(([key, item]) => [
          key,
          describeShape(item, depth + 1)
        ])
    );
  }

  return typeof value;
}

test.beforeAll(async () => {
  s = await createSession();
});

test.afterAll(async () => {
  await disposeSession(s);
});

test('inspect API collection response schemas (GET only)', async () => {
  for (const endpoint of endpoints) {
    const response = await s.ctx.get(endpoint);

    console.log(`\n========== ${endpoint} ==========`);
    console.log('HTTP:', response.status());

    if (!response.ok()) continue;

    const body = await response.json();

    console.log(
      JSON.stringify(describeShape(body), null, 2)
    );
  }
});
