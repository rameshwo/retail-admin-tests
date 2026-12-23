import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { createSession, disposeSession, Session, assertProductMutation } from './api-helpers';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let s: Session;
let form: any;

test.beforeAll(async () => {
  s = await createSession();
  form = await (await s.ctx.get('/api/form-data/product')).json();
});
test.afterAll(async () => { await disposeSession(s); });

const names = (arr: { name: string }[]) => new Set(arr.map(x => x.name));

async function page(p: number, size: number, extra = '') {
  const res = await s.ctx.get(`/api/product?page=${p}&pageSize=${size}${extra}`);
  return { res, body: res.ok() ? await res.json() : null };
}

async function fetchAll(size = 25) {
  const all: any[] = [];
  let total = Infinity;
  for (let p = 1; all.length < total && p < 200; p++) {
    const { body } = await page(p, size);
    total = body.total;
    if (!body.data.length) break;
    all.push(...body.data);
  }
  return { all, total };
}

test.describe('GET /api/product (list)', () => {
  test('returns paged envelope', async () => {
    const { res, body } = await page(1, 25);
    expect(res.status()).toBe(200);
    expect(body.page).toBe(1);
    expect(body.pageSize).toBe(25);
    expect(Number.isInteger(body.total)).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBe(Math.min(25, body.total));
  });

  test('each product has the expected fields and valid values', async () => {
    const { body } = await page(1, 25);
    const statuses = form.options.statuses.map((x: any) => x.value);
    const itemTypes = form.options.itemTypes.map((x: any) => x.value);
    const brandNames = names(form.brands);
    const categoryNames = names(form.categories);
    const taxNames = names(form.taxClasses);

    for (const p of body.data) {
      const tag = `${p.name} (${p.id})`;
      expect(p.id, tag).toMatch(UUID);
      expect(typeof p.name, tag).toBe('string');
      expect(p.name.trim().length, tag).toBeGreaterThan(0);
      expect(typeof p.styleCode, tag).toBe('string');
      expect(statuses, tag).toContain(p.status);
      expect(itemTypes, tag).toContain(p.itemType);
      expect(['standard', 'variant'], tag).toContain(p.classification);
      expect(Number.isInteger(p.variantCount), tag).toBe(true);
      expect(p.variantCount, tag).toBeGreaterThanOrEqual(1);
      expect(typeof p.sellPriceIncTax, tag).toBe('number');
      expect(p.sellPriceIncTax, tag).toBeGreaterThanOrEqual(0);
      expect(p.maxSellPriceIncTax, tag).toBeGreaterThanOrEqual(p.sellPriceIncTax);
      expect(typeof p.isActive, tag).toBe('boolean');
      expect(typeof p.trackStock, tag).toBe('boolean');
      expect(typeof p.onHand, tag).toBe('number');
      expect(Number.isNaN(Date.parse(p.createdAt)), tag).toBe(false);
      if (p.brandName) expect(brandNames, `brand of ${tag}`).toContain(p.brandName);
      if (p.categoryName) expect(categoryNames, `category of ${tag}`).toContain(p.categoryName.split(' / ').pop());
      if (p.taxName) expect(taxNames, `tax of ${tag}`).toContain(p.taxName);

      // softer business-rule checks (reported, do not stop the run)
      expect.soft(p.isActive, `${tag}: isActive should match status`).toBe(p.status === 'active');
      if (p.classification === 'standard') expect.soft(p.variantCount, `${tag} standard => 1 variant`).toBe(1);
      if (p.classification === 'variant') expect.soft(p.variantCount, `${tag} variant => >1 variants`).toBeGreaterThan(1);
    }
  });

  test('pagination covers all products exactly once', async () => {
    const { all, total } = await fetchAll(25);
    expect(all.length).toBe(total);
    expect(new Set(all.map(p => p.id)).size, 'duplicate ids across pages').toBe(all.length);
  });

  test('pagination works for different page sizes', async () => {
    const first = await page(1, 25);
    const total = first.body.total;
    for (const size of [1, 5, 10, 50]) {
      const { body } = await page(1, size);
      expect(body.pageSize).toBe(size);
      expect(body.data.length).toBe(Math.min(size, total));
      expect(body.total).toBe(total);
    }
  });

  test('last partial page and out-of-range page', async () => {
    const { body: b1 } = await page(1, 25);
    const lastPage = Math.ceil(b1.total / 25);
    const { body: last } = await page(lastPage, 25);
    expect(last.data.length).toBe(b1.total - (lastPage - 1) * 25);
    const { body: beyond } = await page(lastPage + 1, 25);
    expect(beyond.data).toHaveLength(0);
    expect(beyond.total).toBe(b1.total);
  });

  test('default ordering is alphabetical by name', async () => {
    const { all } = await fetchAll(25);
    const sorted = [...all].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
    expect.soft(all.map(p => p.name)).toEqual(sorted.map(p => p.name));
  });

  for (const q of ['page=0&pageSize=25', 'page=-1&pageSize=25', 'page=abc&pageSize=25', 'page=1&pageSize=0',
                   'page=1&pageSize=-5', 'page=1&pageSize=100000', 'page=99999999999&pageSize=25', '']) {
    test(`bad paging params never cause 5xx: "${q}"`, async () => {
      const res = await s.ctx.get(`/api/product?${q}`);
      expect(res.status(), await res.text()).toBeLessThan(500);
    });
  }

  test('search param (soft): ?search=Milk narrows the list', async () => {
    for (const key of ['search', 'q', 'query', 'term']) {
      const res = await s.ctx.get(`/api/product?page=1&pageSize=25&${key}=Milk`);
      expect(res.status()).toBeLessThan(500);
      const b = await res.json();
      if (b.total > 0 && b.total < 56) {
        expect(b.data.every((p: any) => /milk/i.test(`${p.name} ${p.styleCode}`))).toBe(true);
        test.info().annotations.push({ type: 'search-param', description: key });
        return;
      }
    }
    test.info().annotations.push({ type: 'note', description: 'No search param name matched (tried search,q,query,term) - tell me the real one' });
  });

  test('SQL/script injection in search does not 5xx', async () => {
    for (const v of ["' OR 1=1 --", '<script>alert(1)</script>', '%00', 'a'.repeat(5000)]) {
      const res = await s.ctx.get(`/api/product?page=1&pageSize=5&search=${encodeURIComponent(v)}`);
      expect(res.status()).toBeLessThan(500);
    }
  });

  test('anonymous request is rejected', async () => {
    const res = await s.anon.get('/api/product?page=1&pageSize=25');
    expect([401, 403]).toContain(res.status());
  });

  test('response time under 3s', async () => {
    const t = Date.now();
    await page(1, 25);
    expect(Date.now() - t).toBeLessThan(3000);
  });
});

test.describe('GET /api/product/{id}', () => {
  test('detail for a listed product (skips if route differs)', async () => {
    const { body } = await page(1, 1);
    const p = body.data[0];
    const res = await s.ctx.get(`/api/product/${p.id}`);
    test.skip(res.status() === 404, 'GET /api/product/{id} not found - send me the real detail URL');
    expect(res.status()).toBe(200);
    const d = await res.json();
    expect(JSON.stringify(d)).toContain(p.id);
    expect(JSON.stringify(d)).toContain(p.name);
  });

  test('unknown id returns 404', async () => {
    const res = await s.ctx.get('/api/product/00000000-0000-0000-0000-000000000000');
    expect([404, 400]).toContain(res.status());
  });

  test('malformed id never 5xx', async () => {
    const res = await s.ctx.get('/api/product/not-a-guid');
    expect(res.status()).toBeLessThan(500);
  });
});

test.describe('POST /api/product validation (disabled in read-only UAT)', () => {
  test.skip(true, 'Safety policy: validation POST probes are writes and are not sent to UAT.');
  test('empty payload is rejected and does not change the product count', async () => {
    const before = (await page(1, 1)).body.total;
    const res = await s.ctx.post('/api/product', { data: {} });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
    expect((await page(1, 1)).body.total).toBe(before);
  });

  test('malformed JSON is rejected without a server error', async () => {
    const res = await s.ctx.post('/api/product', {
      data: '{',
      headers: { 'Content-Type': 'application/json' },
    });
    expect([400, 415, 422]).toContain(res.status());
  });

  test('anonymous create request is rejected', async () => {
    const res = await s.anon.post('/api/product', { data: {} });
    expect([401, 403]).toContain(res.status());
  });
});

/**
 * Create / update / delete. The create payload is large (11 editor tabs), so it is read from
 * config/product-create.payload.json and config/product-update.payload.json copied from
 * DevTools > Network in a disposable UAT tenant. Use QA-AUTOMATION-${RUN_ID} for a unique name.
 */
const dir = path.resolve('config');
const createFile = path.join(dir, 'product-create.payload.json');
const updateFile = path.join(dir, 'product-update.payload.json');
const runId = Date.now().toString(36).toUpperCase();
const load = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/\{\{RUN_ID\}\}|\$\{RUN_ID\}/g, runId));
const responseValue = (body: any, keyPath: string): any => keyPath.split('.').reduce((v, key) => v?.[key], body);
const itemUrl = (id: string) => (process.env.PRODUCT_ITEM_PATH || '').replace('{id}', encodeURIComponent(id));

test.describe('product create / update / delete', () => {
  test.skip(process.env.ALLOW_PRODUCT_MUTATIONS !== 'true' || process.env.RUN_PRODUCT_LIFECYCLE !== 'true', 'Run npm run test:products after confirming disposable UAT product routes and payloads.');
  test.skip(!fs.existsSync(createFile) || !fs.existsSync(updateFile), 'Provide confirmed create/update request payloads in config/.');
  test.describe.configure({ mode: 'serial' });
  let id: string | undefined;
  let before = 0;

  test.afterAll(async () => {
    if (!id) return;
    const { item } = assertProductMutation('DELETE');
    const url = item.replace('{id}', encodeURIComponent(id));
    const current = await s.ctx.get(url);
    if (current.status() === 404 || current.status() === 410) return;
    const cleanup = await s.ctx.delete(url);
    expect([200, 204, 404, 410], 'cleanup must target only the product ID created in this run').toContain(cleanup.status());
  });

  test('create', async () => {
    const { collection, idPath } = assertProductMutation('POST');
    before = (await page(1, 1)).body.total;
    const payload = load(createFile);
    if (!JSON.stringify(payload).includes(`QA-AUTOMATION-${runId}`))
      throw new Error('Create payload must include a unique QA-AUTOMATION-{{RUN_ID}} product name.');
    const res = await s.ctx.post(collection, { data: payload });
    expect([200, 201], await res.text()).toContain(res.status());
    const body = await res.json().catch(() => ({}));
    id = responseValue(body, idPath);
    expect(id, 'create should return the new id').toBeTruthy();
    expect((await page(1, 1)).body.total).toBe(before + 1);
  });

  test('created product appears in list', async () => {
    const { all } = await fetchAll(50);
    expect(all.find(p => p.id === id)).toBeTruthy();
  });

  test('update', async () => {
    test.skip(!id || !fs.existsSync(updateFile), 'no id or product.update.json');
    const { item } = assertProductMutation('PUT');
    const res = await s.ctx.put(itemUrl(id!), { data: { ...load(updateFile), id } });
    expect([200, 204], await res.text()).toContain(res.status());
  });

  test('duplicate styleCode/sku is rejected (4xx)', async () => {
    const { collection, idPath } = assertProductMutation('POST');
    const duplicatePayload = load(createFile);
    duplicatePayload.name = `QA-AUTOMATION-${runId}-DUPLICATE`;
    const res = await s.ctx.post(collection, { data: duplicatePayload });
    expect.soft(res.status(), 'duplicate create should not succeed').toBeGreaterThanOrEqual(400);
    if (res.ok()) {
      const body = await res.json().catch(() => ({}));
      const dup = responseValue(body, idPath);
      if (dup) {
        const { item } = assertProductMutation('DELETE');
        const cleanup = await s.ctx.delete(item.replace('{id}', encodeURIComponent(String(dup))));
        expect([200, 204, 404, 410]).toContain(cleanup.status());
      }
    }
  });

  test('delete', async () => {
    test.skip(!id, 'no id');
    const { item } = assertProductMutation('DELETE');
    const res = await s.ctx.delete(item.replace('{id}', encodeURIComponent(id!)));
    expect([200, 204], await res.text()).toContain(res.status());
    expect((await page(1, 1)).body.total).toBe(before);
  });
});
