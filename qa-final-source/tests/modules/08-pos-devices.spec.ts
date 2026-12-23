import { test } from '@playwright/test';
import {
  createSession,
  disposeSession,
  Session
} from '../api/api-helpers';

let s: Session;

test.describe(
  'POS registers, devices, printers and receipts — GET-only API checks',
  () => {
    test.beforeAll(async () => {
      s = await createSession();
    });

    test.afterAll(async () => {
      await disposeSession(s);
    });

    const endpoints = [
      '/api/device/register?page=1&pageSize=10',
      '/api/device/pos-device?page=1&pageSize=10',
      '/api/device/printer?page=1&pageSize=10',
      '/api/receipt-template?page=1&pageSize=10',
      '/api/form-data/device'
    ];

    for (const endpoint of endpoints) {
      test('GET ' + endpoint, async () => {
        const response = await s.ctx.get(endpoint);
        const body = await response.text();

        if (response.status() !== 200) {
          throw new Error([
            `API endpoint failed: ${endpoint}`,
            'Expected: HTTP 200',
            `Received: HTTP ${response.status()}`,
            `Response: ${body.slice(0, 3000)}`
          ].join('\n'));
        }

        if (
          !(response.headers()['content-type'] || '')
            .toLowerCase()
            .includes('application/json')
        ) {
          throw new Error(
            `Expected JSON response from ${endpoint}`
          );
        }

        const json = JSON.parse(body);

        if (json === null || typeof json !== 'object') {
          throw new Error(
            `Invalid JSON response from ${endpoint}`
          );
        }
      });
    }
  }
);
