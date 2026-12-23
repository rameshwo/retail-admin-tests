import { test, expect } from '@playwright/test';
import { createSession, disposeSession, Session } from './api-helpers';

let s: Session;
let sum: any;
let form: any;
let products: any[] = [];

test.beforeAll(async () => {
  s = await createSession();
  const res = await s.ctx.get('/api/missing-detail/summary');
  expect(res.status()).toBe(200);
  sum = await res.json();
  form = await (await s.ctx.get('/api/form-data/product')).json();
  let total = Infinity;
  for (let p = 1; products.length < total && p < 100; p++) {
    const b = await (await s.ctx.get(`/api/product?page=${p}&pageSize=100`)).json();
    total = b.total;
    if (!b.data.length) break;
    products.push(...b.data);
  }
});
test.afterAll(async () => { await disposeSession(s); });

test.describe('GET /api/missing-detail/summary', () => {
  test('envelope and rule shape', async () => {
    expect(Number.isInteger(sum.productCount)).toBe(true);
    expect(Array.isArray(sum.rules)).toBe(true);
    for (const r of sum.rules) {
      expect(typeof r.code).toBe('string');
      expect(r.label.length).toBeGreaterThan(0);
      expect(r.reason.length).toBeGreaterThan(0);
      expect(['blocking', 'improve']).toContain(r.severity);
      expect(['sku', 'product']).toContain(r.level);
      expect(Number.isInteger(r.count)).toBe(true);
      expect(r.count).toBeGreaterThanOrEqual(0);
    }
  });

  test('rule codes are unique and match options.missingDetails', async () => {
    const codes = sum.rules.map((r: any) => r.code);
    expect(new Set(codes).size).toBe(codes.length);
    const expected = form.options.missingDetails.map((m: any) => m.value).filter((v: string) => v !== 'industry_details');
    for (const c of expected) expect(codes, `rule ${c} missing`).toContain(c);
    for (const r of sum.rules) {
      const opt = form.options.missingDetails.find((m: any) => m.value === r.code);
      if (opt) expect(r.label, r.code).toBe(opt.label);
    }
  });

  test('productCount equals the product list total', async () => {
    const b = await (await s.ctx.get('/api/product?page=1&pageSize=1')).json();
    expect(sum.productCount).toBe(b.total);
  });

  test('product-level counts never exceed productCount', async () => {
    for (const r of sum.rules.filter((x: any) => x.level === 'product'))
      expect(r.count, r.code).toBeLessThanOrEqual(sum.productCount);
  });

  test('sku-level counts never exceed the total number of SKUs (sum of variantCount)', async () => {
    const skus = products.reduce((n, p) => n + p.variantCount, 0);
    for (const r of sum.rules.filter((x: any) => x.level === 'sku'))
      expect(r.count, `${r.code} > ${skus} SKUs`).toBeLessThanOrEqual(skus);
  });

  test('no_stock count agrees with products that show onHand 0 and track stock', async () => {
    const rule = sum.rules.find((r: any) => r.code === 'no_stock');
    const zeroProducts = products.filter(p => p.trackStock && p.onHand <= 0).length;
    expect.soft(rule.count, 'no_stock should be >= products with zero stock').toBeGreaterThanOrEqual(zeroProducts);
  });

  test('no_price count is 0 when every listed product has a price > 0', async () => {
    const rule = sum.rules.find((r: any) => r.code === 'no_price');
    const free = products.filter(p => !(p.sellPriceIncTax > 0)).length;
    expect.soft(rule.count).toBe(free);
  });

  test('blocking rules come with a fix target', async () => {
    for (const r of sum.rules) {
      expect(r.fix, r.code).toBeTruthy();
      expect(r.editorTab, r.code).toBeTruthy();
    }
  });

  test('anonymous request is rejected', async () => {
    const res = await s.anon.get('/api/missing-detail/summary');
    expect([401, 403]).toContain(res.status());
  });
});
