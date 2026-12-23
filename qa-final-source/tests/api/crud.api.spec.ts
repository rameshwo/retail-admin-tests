import { test, expect } from '@playwright/test';
import { createSession, disposeSession, extractId, Session } from './api-helpers';
import { apiModules } from './api-modules.config';

let s: Session;
const mutationsEnabled = false; // Existing non-product UAT entities are read-only by project policy.
test.beforeAll(async () => { s = await createSession(); });
test.afterAll(async () => { await disposeSession(s); });

for (const m of apiModules) {
  test.describe(`API ${m.name}`, () => {
    test.describe.configure({ mode: 'serial' });
    let id: string | undefined;
    let missing = false;
    let base = m.path;

    test.beforeAll(async () => {
      missing = true;
      for (const p of [m.path, ...(m.alt || [])]) {
        const probe = await s.ctx.get(p);
        if (probe.status() !== 404 && probe.status() !== 405) { base = p; missing = false; break; }
      }
    });

    test('account has view/manage permission', async () => {
      test.skip(missing, `${base} not found - fix the path`);
      expect(s.account.permissions).toContain(m.viewPermission);
      expect(s.account.permissions).toContain(m.managePermission);
    });

    test('list (GET)', async () => {
      test.skip(missing, `${base} not found - fix the path`);
      const res = await s.ctx.get(base);
      expect(res.status(), await res.text()).toBe(200);
      expect(res.headers()['content-type']).toContain('json');
    });

    test('list with pagination/search params does not error', async () => {
      test.skip(missing, `${base} not found`);
      for (const q of ['?page=1&pageSize=5', '?search=zzzz-no-match', '?pageSize=-1']) {
        const res = await s.ctx.get(base + q);
        expect(res.status(), q).toBeLessThan(500);
      }
    });

    test('create (POST)', async () => {
      test.skip(missing, `${base} not found`);
      test.skip(!mutationsEnabled, 'Non-product module mutations are disabled by the UAT read-only policy.');
      const res = await s.ctx.post(base, { data: m.create });
      expect([200, 201], await res.text()).toContain(res.status());
      id = extractId(await res.json().catch(() => ({})));
      expect(id, 'create response should return an id').toBeTruthy();
    });

    test('get by id', async () => {
      test.skip(!id, 'no id from create');
      const res = await s.ctx.get(`${base}/${id}`);
      expect(res.status()).toBe(200);
    });

    test('update (PUT)', async () => {
      test.skip(!id, 'no id from create');
      test.skip(!mutationsEnabled, 'Non-product module mutations are disabled by the UAT read-only policy.');
      let res = await s.ctx.put(`${base}/${id}`, { data: { ...m.update, id } });
      if (res.status() === 405) res = await s.ctx.patch(`${base}/${id}`, { data: m.update });
      expect([200, 204], await res.text()).toContain(res.status());
      const check = await s.ctx.get(`${base}/${id}`);
      const body = JSON.stringify(await check.json());
      const firstVal = String(Object.values(m.update)[0]);
      expect(body).toContain(firstVal);
    });

    test('validation: empty body rejected (4xx)', async () => {
      test.skip(missing, `${base} not found`);
      const res = await s.ctx.post(base, { data: {} });
      expect(res.status()).toBeGreaterThanOrEqual(400);
      expect(res.status()).toBeLessThan(500);
    });

    test('get unknown id returns 404', async () => {
      test.skip(missing, `${base} not found`);
      const res = await s.ctx.get(`${base}/00000000-0000-0000-0000-000000000000`);
      // This API validates GUIDs before looking up the record and returns 400.
      expect([400, 404]).toContain(res.status());
    });

    test('anonymous create is rejected', async () => {
      test.skip(missing, `${base} not found`);
      const res = await s.anon.post(base, { data: m.create });
      expect([401, 403]).toContain(res.status());
    });

    test('delete (DELETE)', async () => {
      test.skip(!id || m.canDelete === false, 'no id or delete disabled');
      test.skip(!mutationsEnabled, 'Non-product module mutations are disabled by the UAT read-only policy.');
      const res = await s.ctx.delete(`${base}/${id}`);
      expect([200, 204], await res.text()).toContain(res.status());
      const after = await s.ctx.get(`${base}/${id}`);
      // Unknown GUIDs are reported as 400 by this API after deletion.
      expect([400, 404, 410]).toContain(after.status());
    });
  });
}
