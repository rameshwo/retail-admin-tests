import { test } from '@playwright/test';
import { createSession, disposeSession, Session } from '../api/api-helpers';
import { assertModuleEndpoint } from './module-runner';

let s: Session;
test.describe('Tax, units, stock areas and reporting settings — GET-only API checks', () => {
  test.beforeAll(async () => { s = await createSession(); });
  test.afterAll(async () => { await disposeSession(s); });
  for (const endpoint of ["/api/settings/unit","/api/settings/tax","/api/settings/reporting-group","/api/form-data/settings"]) {
    test('GET ' + endpoint, async () => assertModuleEndpoint(s.ctx, endpoint));
  }
});

