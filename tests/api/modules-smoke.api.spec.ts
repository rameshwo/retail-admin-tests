import { test, expect } from '@playwright/test';
import fs from 'fs';
import { createSession, disposeSession, Session } from './api-helpers';
import { MODULES } from '../modules.registry';

let s: Session;
const report: Record<string, any> = {};

test.beforeAll(async () => { s = await createSession(); });
test.afterAll(async () => {
  fs.writeFileSync('module-report.json', JSON.stringify(report, null, 2));
  console.table(Object.entries(report).map(([k, v]: any) => ({ module: k, permissions: v.permissions, apiPath: v.apiPath, status: v.status })));
  await disposeSession(s);
});

test('every permission on the account belongs to a known module', async () => {

  const known = new Set(MODULES.map(m => m.permission));
  const prefixes = new Set<string>(s.account.permissions.map((p: string) => p.split('.')[0]));
  const uncovered = [...prefixes].filter(p => !known.has(p));
  expect(uncovered, `Unmatched permissions: ${JSON.stringify(uncovered)}`).toEqual([]);
});

for (const m of MODULES) {
  test.describe(`API module: ${m.label}`, { tag: `@${m.key}` }, () => {
    let path: string | undefined;

    test.beforeAll(async () => {
      report[m.key] = { permissions: s.account.permissions.filter((p: string) => p.startsWith(m.permission + '.')).join(','), apiPath: null, status: 'no endpoint found' };
      for (const p of m.api) {
        const r = await s.ctx.get(p);
        if (r.status() !== 404 && r.status() !== 405) { path = p; report[m.key].apiPath = p; report[m.key].status = r.status(); break; }
      }
    });

    test('account holds permissions for this module', async () => {
      const perms = s.account.permissions.filter((p: string) => p.startsWith(m.permission + '.'));
      expect(perms.length, `no ${m.permission}.* permission`).toBeGreaterThan(0);
    });

    test('list endpoint responds 200 with JSON', async () => {
      test.skip(!path, `no endpoint found for ${m.key} - add the real path to modules.registry.ts`);
      const r = await s.ctx.get(path!);
      expect(r.status(), await r.text()).toBe(200);
      expect(r.headers()['content-type']).toContain('json');
      await r.json();
    });

    test('list is fast (<3s) and has no server error with paging params', async () => {
      test.skip(!path, 'no endpoint found');
      const sep = path!.includes('?') ? '&' : '?';
      const t = Date.now();
      const r = await s.ctx.get(`${path}${sep}page=1&pageSize=10`);
      expect(r.status()).toBeLessThan(500);
      expect(Date.now() - t).toBeLessThan(3000);
    });

    test('anonymous access is rejected', async () => {
      test.skip(!path, 'no endpoint found');
      const r = await s.anon.get(path!);
      expect([401, 403]).toContain(r.status());
    });

    test('empty create request is rejected without a server error', async () => {
      test.skip(!path, 'no endpoint found');
      const collection = path!.split('?')[0];
      const r = await s.ctx.post(collection, { data: {} });
      // View-only resources may reject writes as method-not-allowed or forbidden.
      expect([400, 401, 403, 404, 405, 415, 422]).toContain(r.status());
    });

    test('anonymous create request is rejected', async () => {
      test.skip(!path, 'no endpoint found');
      const collection = path!.split('?')[0];
      const r = await s.anon.post(collection, { data: {} });
      expect([401, 403, 404, 405, 415]).toContain(r.status());
    });

    test('tampered token is rejected', async () => {
      test.skip(!path, 'no endpoint found');
      const r = await s.anon.get(path!, { headers: { Authorization: `Bearer ${s.token.slice(0, -4)}AAAA` } });
      expect([401, 403]).toContain(r.status());
    });
  });
}
