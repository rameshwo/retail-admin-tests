import { test } from '@playwright/test';
import { createSession, disposeSession, Session } from '../api/api-helpers';
import { assertModuleEndpoint } from './module-runner';

let s: Session;
test.describe('Payroll, roster and time entries — GET-only API checks', () => {
  test.beforeAll(async () => { s = await createSession(); });
  test.afterAll(async () => { await disposeSession(s); });
  for (const endpoint of ["/api/form-data/payroll","/api/employee?page=1\u0026pageSize=10\u0026isActive=true","/api/roster-shift?weekStart=${ROSTER_WEEK_START}","/api/time-entry?page=1\u0026pageSize=10","/api/time-entry/summary"]) {
    test('GET ' + endpoint, async () => assertModuleEndpoint(s.ctx, endpoint));
  }
});

