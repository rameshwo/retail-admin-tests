import { test, expect } from '@playwright/test';
import { createSession, disposeSession, Session } from './api-helpers';

let s: Session;
test.beforeAll(async () => { s = await createSession(); });
test.afterAll(async () => { await disposeSession(s); });

test.describe('Account and stock adjustment APIs', () => {
  test('account/me returns account, business, location and permission data', async () => {
    const r = await s.ctx.get('/api/account/me');
    expect(r.status()).toBe(200);
    const me = await r.json();
    for (const key of ['userId', 'email', 'businessId', 'businessName', 'locationId', 'locationName', 'industry'])
      expect(me).toHaveProperty(key);
    expect(me.industry).toHaveProperty('code');
    expect(Array.isArray(me.permissions)).toBe(true);
    expect(Array.isArray(me.locations)).toBe(true);
    for (const permission of ['product.view', 'inventory.view', 'supplier.view', 'customer.view'])
      expect(me.permissions).toContain(permission);
  });

  test('stock-adjustment list has a valid paged envelope', async () => {
    const r = await s.ctx.get('/api/stock-adjustment?page=1&pageSize=10');
    expect(r.status()).toBe(200);
    const body = await r.json();
    expect(body.page).toBe(1);
    expect(body.pageSize).toBe(10);
    expect(typeof body.total).toBe('number');
    expect(Array.isArray(body.data)).toBe(true);
  });

  test('stock-adjustment form data exposes all adjustment option groups', async () => {
    const r = await s.ctx.get('/api/form-data/stock-adjustment');
    expect(r.status()).toBe(200);
    const data = await r.json();
    for (const key of ['locations', 'types', 'statuses', 'addReasons', 'removeReasons', 'statusReasons', 'batchReasons', 'areaReasons', 'areas', 'batchDateTypes', 'documentTypes'])
      expect(Array.isArray(data[key]), key).toBe(true);
    expect(data.types.map((x: any) => x.value)).toEqual(expect.arrayContaining(['add', 'remove', 'status', 'batch', 'area']));
    expect(data.statuses.map((x: any) => x.value)).toEqual(expect.arrayContaining(['sellable', 'damaged', 'quarantine']));
    expect(data.batchDateTypes.map((x: any) => x.value)).toEqual(expect.arrayContaining(['best_before', 'use_by', 'expiry', 'packed_on', 'sell_by']));
  });

  test('invalid stock-adjustment paging is rejected or normalized without a server error', async () => {
    const r = await s.ctx.get('/api/stock-adjustment?page=-1&pageSize=0');
    expect(r.status()).toBeLessThan(500);
    if (r.status() === 200) {
      const body = await r.json();
      expect(typeof body.page).toBe('number');
      expect(typeof body.pageSize).toBe('number');
      expect(Array.isArray(body.data)).toBe(true);
    }
  });
});

test.describe('Purchasing read APIs', () => {
  const lists = [
    ['/api/supplier?page=1&pageSize=10', 'Suppliers'],
    ['/api/purchase-order?page=1&pageSize=10', 'Purchase orders'],
    ['/api/goods-receipt?page=1&pageSize=10', 'Goods receipts'],
    ['/api/supplier-invoice?page=1&pageSize=10', 'Supplier invoices'],
  ] as const;

  for (const [path, name] of lists) {
    test(`${name} list endpoint returns a successful JSON response`, async () => {
      const r = await s.ctx.get(path);
      expect(r.status(), path).toBe(200);
      const body = await r.json();
      expect(body && typeof body).toBe('object');
      const rows = Array.isArray(body) ? body : body.data ?? body.items ?? body.results;
      if (rows !== undefined) expect(Array.isArray(rows), path).toBe(true);
      if (body.page !== undefined) expect(body.page, path).toBe(1);
      if (body.pageSize !== undefined) expect(body.pageSize, path).toBe(10);
    });
  }

  test('purchasing form-data endpoint returns a JSON configuration object', async () => {
    const r = await s.ctx.get('/api/form-data/purchasing');
    expect(r.status()).toBe(200);
    const body = await r.json();
    expect(body && typeof body).toBe('object');
    expect(Array.isArray(body.locations)).toBe(true);
    expect(body.locations.length).toBeGreaterThan(0);
  });

  test('supplier invoice summary exposes numeric totals', async () => {
    const r = await s.ctx.get('/api/supplier-invoice/summary');
    expect(r.status()).toBe(200);
    const body = await r.json();
    expect(body && typeof body).toBe('object');
    expect(Object.keys(body).length).toBeGreaterThan(0);
    for (const [key, value] of Object.entries(body))
      if (typeof value === 'number') expect(Number.isFinite(value), key).toBe(true);
  });

  for (const [path, name] of [
    ['/api/supplier?page=1&pageSize=10', 'suppliers'],
    ['/api/purchase-order?page=1&pageSize=10', 'purchase orders'],
    ['/api/goods-receipt?page=1&pageSize=10', 'goods receipts'],
    ['/api/supplier-invoice?page=1&pageSize=10', 'supplier invoices'],
    ['/api/form-data/purchasing', 'purchasing form data'],
    ['/api/supplier-invoice/summary', 'supplier invoice summary'],
  ] as const) {
    test(`anonymous caller cannot read ${name}`, async () => {
      const r = await s.anon.get(path);
      expect([401, 403]).toContain(r.status());
    });
  }

  for (const [path, name] of [
    ['/api/supplier', 'suppliers'],
    ['/api/purchase-order', 'purchase orders'],
    ['/api/goods-receipt', 'goods receipts'],
    ['/api/supplier-invoice', 'supplier invoices'],
  ] as const) {
    test(`invalid ${name} pagination never causes a server error`, async () => {
      const r = await s.ctx.get(`${path}?page=-1&pageSize=0`);
      expect(r.status()).toBeLessThan(500);
      if (r.status() === 200) expect(await r.json()).toBeTruthy();
    });
  }
});
