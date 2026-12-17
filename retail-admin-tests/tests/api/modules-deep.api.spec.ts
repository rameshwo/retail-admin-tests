import { test, expect } from '@playwright/test';
import { createSession, disposeSession, Session } from './api-helpers';
import { MODULES } from '../modules.registry';

let s: Session;
test.beforeAll(async () => { s = await createSession(); });
test.afterAll(async () => { await disposeSession(s); });

function items(body: any): any[] | null {
  if (Array.isArray(body)) return body;
  for (const k of ['data', 'items', 'results', 'rows'])
    if (Array.isArray(body?.[k])) return body[k];
  const arrays = Object.values(body || {}).filter(Array.isArray) as any[][];
  return arrays.length === 1 ? arrays[0] : null;
}

const SENSITIVE = /^(password|passwordhash|pwd|secret|apikey|accesstoken|refreshtoken|salt|otp|pin)$/i;
function sensitiveKeys(o: any, path = ''): string[] {
  if (!o || typeof o !== 'object') return [];
  return Object.entries(o).flatMap(([k, v]) =>
    (SENSITIVE.test(k) && v ? [`${path}${k}`] : []).concat(sensitiveKeys(v, `${path}${k}.`)));
}

for (const m of MODULES) {
  test.describe(`Deep API: ${m.label}`, { tag: `@${m.key}` }, () => {
    let path: string | undefined;
    let body: any;
    let list: any[] | null = null;

    test.beforeAll(async () => {
      for (const p of m.api) {
        const r = await s.ctx.get(p);
        if (r.status() === 200) { path = p; body = await r.json().catch(() => null); list = items(body); break; }
      }
    });

    const base = () => path!.split('?')[0];

    test('response is a list or paged envelope with identifiable items', async () => {
      test.skip(!path, 'no 200 endpoint yet');
      if (list === null) {
        test.info().annotations.push({ type: 'shape', description: `non-list response, keys: ${Object.keys(body || {}).join(',')}` });
        return;
      }
      for (const it of list.slice(0, 50)) expect(it && typeof it === 'object', 'items should be objects').toBe(true);
      const ids = list.map(x => x.id).filter(Boolean);
      expect(new Set(ids).size, 'duplicate ids').toBe(ids.length);
      test.info().annotations.push({ type: 'count', description: String(list.length) });
    });

    test('no passwords, secrets or tokens are returned', async () => {
      test.skip(!path, 'no 200 endpoint yet');
      expect(sensitiveKeys(body), 'sensitive fields exposed').toEqual([]);
    });

    test('paged envelope honours pageSize', async () => {
      test.skip(!path || !body || typeof body.pageSize !== 'number', 'not a paged endpoint');
      // Some registry paths include default paging parameters (for example,
      // /api/product?page=1&pageSize=5). Use the collection URL so duplicate
      // query keys cannot cause the server to honor the earlier value.
      const r = await s.ctx.get(`${base()}?page=1&pageSize=1`);
      const b = await r.json();
      expect(items(b)!.length).toBeLessThanOrEqual(1);
    });

    test('detail by id returns the same record', async () => {
      test.skip(!path || !list || !list.length || !list[0].id, 'no records with id to open');
      const id = list![0].id;
      const r = await s.ctx.get(`${base()}/${id}`);
      test.skip(r.status() === 404 || r.status() === 405, `GET ${base()}/{id} not available - find real detail URL in DevTools`);
      expect(r.status()).toBe(200);
      expect(JSON.stringify(await r.json())).toContain(id);
    });

    test('unknown id gives 404/400, never 5xx', async () => {
      test.skip(!path, 'no 200 endpoint yet');
      const r = await s.ctx.get(`${base()}/00000000-0000-0000-0000-000000000000`);
      expect(r.status()).toBeLessThan(500);
      expect([404, 400, 405]).toContain(r.status());
    });

    test('malformed id and injection strings never 5xx', async () => {
      test.skip(!path, 'no 200 endpoint yet');
      for (const v of ['not-a-guid', "'%20OR%201=1--", '%3Cscript%3E']) {
        const r = await s.ctx.get(`${base()}/${v}`);
        expect(r.status(), v).toBeLessThan(500);
      }
    });
  });
}
