import { test, expect } from '@playwright/test';
import fs from 'fs';
import { createSession, disposeSession, Session } from './api-helpers';

/**
 * Runs only after discover.api.spec.ts has written api-endpoints.json.
 * - Every GET (without path params) must not return 5xx with a valid token.
 * - Every endpoint must reject anonymous calls (401/403), except login/public ones.
 */
const file = 'api-endpoints.json';
const endpoints: { method: string; path: string }[] = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
const PUBLIC = /account\/(login|forgot|reset|verify|refresh|register)|health|swagger/i;

test.describe('API smoke from swagger', () => {
  test.skip(endpoints.length === 0, 'api-endpoints.json missing - run discover first');
  let s: Session;
  test.beforeAll(async () => { s = await createSession(); });
  test.afterAll(async () => { await disposeSession(s); });

  for (const e of endpoints.filter(x => x.method === 'GET' && !x.path.includes('{'))) {
    test(`GET ${e.path} authed -> no 5xx`, async () => {
      const res = await s.ctx.get(e.path);
      expect(res.status(), await res.text()).toBeLessThan(500);
    });
  }

  for (const e of endpoints.filter(x => !PUBLIC.test(x.path) && !x.path.includes('{'))) {
    test(`${e.method} ${e.path} anonymous -> 401/403`, async () => {
      const res = await s.anon.fetch(e.path, { method: e.method, data: e.method === 'GET' ? undefined : {} });
      expect([401, 403]).toContain(res.status());
    });
  }
});
