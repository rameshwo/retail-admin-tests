import { test } from '@playwright/test';
import { createSession, disposeSession, Session } from '../api/api-helpers';
import { assertModuleEndpoint } from './module-runner';

let s: Session;
test.describe('Loyalty and gift cards — GET-only API checks', () => {
  test.beforeAll(async () => { s = await createSession(); });
  test.afterAll(async () => { await disposeSession(s); });
  for (const endpoint of ["/api/form-data/loyalty","/api/loyalty/overview","/api/loyalty/program","/api/loyalty-member?page=1\u0026pageSize=10","/api/form-data/gift-card","/api/gift-card?page=1\u0026pageSize=10","/api/gift-card/summary"]) {
    test('GET ' + endpoint, async () => assertModuleEndpoint(s.ctx, endpoint));
  }
});

