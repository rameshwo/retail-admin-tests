import { test } from '@playwright/test';
import { createSession, disposeSession, Session } from '../api/api-helpers';
import { assertModuleEndpoint } from './module-runner';

let s: Session;
test.describe('Promotions — GET-only API checks', () => {
  test.beforeAll(async () => { s = await createSession(); });
  test.afterAll(async () => { await disposeSession(s); });
  for (const endpoint of ["/api/promotion?page=1\u0026pageSize=10","/api/form-data/promotion","/api/promotion/summary"]) {
    test('GET ' + endpoint, async () => assertModuleEndpoint(s.ctx, endpoint));
  }
});

