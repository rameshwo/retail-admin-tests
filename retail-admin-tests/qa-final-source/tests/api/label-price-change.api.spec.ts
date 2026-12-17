import { test, expect } from '@playwright/test';
import { createSession, disposeSession, Session } from './api-helpers';

let s: Session;
let label: any;
let priceChange: any;

test.beforeAll(async () => {
  s = await createSession();
  const [labels, prices] = await Promise.all([
    s.ctx.get('/api/form-data/label'),
    s.ctx.get('/api/form-data/price-change'),
  ]);
  expect(labels.status(), 'label form-data').toBe(200);
  expect(prices.status(), 'price-change form-data').toBe(200);
  label = await labels.json();
  priceChange = await prices.json();
});
test.afterAll(async () => { await disposeSession(s); });

test.describe('Labels and barcodes form data', () => {
  test('returns the eight supported templates with fields and valid default sizes', async () => {
    expect(label.templates).toHaveLength(8);
    const sizes = new Set(label.sizes.map((x: any) => x.value));
    const fields = new Set(label.fields.map((x: any) => x.value));
    expect(new Set(label.templates.map((x: any) => x.value)).size).toBe(8);
    for (const template of label.templates) {
      expect(template.label).toBeTruthy();
      expect(sizes.has(template.defaultSize), `${template.value} defaultSize`).toBe(true);
      expect(template.fields.length, template.value).toBeGreaterThan(0);
      for (const field of template.fields)
        expect(fields.has(field), `${template.value} references unknown field ${field}`).toBe(true);
    }
  });

  test('all six label sizes have positive dimensions and usable grid counts', async () => {
    expect(label.sizes).toHaveLength(6);
    expect(new Set(label.sizes.map((x: any) => x.value)).size).toBe(6);
    for (const size of label.sizes) {
      expect(size.widthMm).toBeGreaterThan(0);
      expect(size.heightMm).toBeGreaterThan(0);
      expect(Number.isInteger(size.columns) && size.columns > 0).toBe(true);
      expect(Number.isInteger(size.rows) && size.rows > 0).toBe(true);
    }
    expect(label.sizes.find((x: any) => x.value === 'a4_24').columns * label.sizes.find((x: any) => x.value === 'a4_24').rows).toBe(24);
    expect(label.sizes.find((x: any) => x.value === 'a4_65').columns * label.sizes.find((x: any) => x.value === 'a4_65').rows).toBe(65);
  });

  test('supports the documented barcode formats, embeds and optional empty lists', async () => {
    expect(label.formats.map((x: any) => x.value)).toEqual(expect.arrayContaining(['ean13', 'upca', 'code128', 'qr']));
    expect(label.embeds.map((x: any) => x.value)).toEqual(expect.arrayContaining(['weight', 'price']));
    for (const key of ['locations', 'printers', 'customerGroups']) expect(Array.isArray(label[key]), key).toBe(true);
    expect(label.locations.length).toBeGreaterThan(0);
    expect(Array.isArray(label.printers)).toBe(true); // Empty printer configuration is valid UAT data.
    expect(Array.isArray(label.customerGroups)).toBe(true);
  });

  test('anonymous caller cannot read label configuration', async () => {
    const r = await s.anon.get('/api/form-data/label');
    expect([401, 403]).toContain(r.status());
  });
});

test.describe('Bulk price change form data and list', () => {
  test('returns every status, direction, method, rounding and reason option', async () => {
    const expected: Record<string, string[]> = {
      statuses: ['draft', 'scheduled', 'applied', 'cancelled', 'reversed'],
      directions: ['increase', 'decrease', 'set'],
      methods: ['percent', 'amount'],
      roundings: ['none', 'end_95', 'end_99', 'nearest_005', 'nearest_010', 'whole'],
      reasons: ['supplier_cost', 'market', 'promotion_ending', 'seasonal', 'margin', 'metal_rates', 'other'],
    };
    for (const [key, values] of Object.entries(expected)) {
      expect(Array.isArray(priceChange[key]), key).toBe(true);
      expect(priceChange[key].map((x: any) => x.value), key).toEqual(expect.arrayContaining(values));
      expect(new Set(priceChange[key].map((x: any) => x.value)).size, `${key} unique values`).toBe(priceChange[key].length);
    }
    expect(typeof priceChange.canManage).toBe('boolean');
    for (const key of ['categories', 'brands', 'suppliers']) expect(Array.isArray(priceChange[key]), key).toBe(true);
  });

  test('price change list returns a successful JSON response with valid paging', async () => {
    const r = await s.ctx.get('/api/price-change?page=1&pageSize=10');
    expect(r.status()).toBe(200);
    const body = await r.json();
    expect(body && typeof body).toBe('object');
    const rows = Array.isArray(body) ? body : body.data ?? body.items ?? body.results;
    if (rows !== undefined) expect(Array.isArray(rows)).toBe(true);
    if (body.page !== undefined) expect(body.page).toBe(1);
    if (body.pageSize !== undefined) expect(body.pageSize).toBe(10);
  });

  test('anonymous caller cannot read price-change configuration', async () => {
    const r = await s.anon.get('/api/form-data/price-change');
    expect([401, 403]).toContain(r.status());
  });

  test('invalid price-change paging never causes a server error', async () => {
    const r = await s.ctx.get('/api/price-change?page=-1&pageSize=0');
    expect(r.status()).toBeLessThan(500);
    if (r.status() === 200) expect(await r.json()).toBeTruthy();
  });
});
