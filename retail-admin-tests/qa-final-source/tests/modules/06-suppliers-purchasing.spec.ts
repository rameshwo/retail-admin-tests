import { test } from '@playwright/test';
import { createSession, disposeSession, Session } from '../api/api-helpers';
import { assertModuleEndpoint } from './module-runner';

let s: Session;
test.describe('Suppliers and purchasing — GET-only API checks', () => {
  test.beforeAll(async () => { s = await createSession(); });
  test.afterAll(async () => { await disposeSession(s); });
  for (const endpoint of ["/api/supplier?page=1\u0026pageSize=10","/api/purchase-order?page=1\u0026pageSize=10","/api/form-data/purchasing","/api/goods-receipt?page=1\u0026pageSize=10","/api/supplier-invoice?page=1\u0026pageSize=10","/api/supplier-invoice/summary","/api/purchase-credit-note?page=1\u0026pageSize=10"]) {
    test('GET ' + endpoint, async () => assertModuleEndpoint(s.ctx, endpoint));
  }
});

