import { test } from '@playwright/test';
import { createSession, disposeSession, Session } from '../api/api-helpers';
import { assertModuleEndpoint } from './module-runner';

let s: Session;
test.describe('Head office, franchise and data distribution — GET-only API checks', () => {
  test.beforeAll(async () => { s = await createSession(); });
  test.afterAll(async () => { await disposeSession(s); });
  for (const endpoint of ["/api/location?page=1\u0026pageSize=10","/api/company?page=1\u0026pageSize=10","/api/franchisee?page=1\u0026pageSize=10","/api/location-group?page=1\u0026pageSize=10","/api/form-data/head-office","/api/form-data/distribution","/api/distribution/settings","/api/distribution/overview"]) {
    test('GET ' + endpoint, async () => assertModuleEndpoint(s.ctx, endpoint));
  }
});

