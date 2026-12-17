import { test, expect } from '@playwright/test';
import { createSession, disposeSession, Session } from './api-helpers';

let s: Session;
let f: any;
test.beforeAll(async () => {
  s = await createSession();
  const res = await s.ctx.get('/api/form-data/product');
  expect(res.status()).toBe(200);
  f = await res.json();
});
test.afterAll(async () => { await disposeSession(s); });

const unique = (arr: any[], key = 'id') => new Set(arr.map(x => x[key])).size === arr.length;

test.describe('GET /api/form-data/product', () => {
  test('has every top-level lookup', async () => {
    for (const k of ['categories', 'brands', 'tags', 'taxClasses', 'tax', 'weightUnits', 'dimensionUnits', 'units',
      'barcodeTypes', 'channels', 'suppliers', 'locations', 'stockLocations', 'locationGroups', 'attributes',
      'countries', 'industry', 'industries', 'industryFields', 'tabs', 'options'])
      expect(f, `missing ${k}`).toHaveProperty(k);
  });

  test('anonymous request is rejected', async () => {
    const res = await s.anon.get('/api/form-data/product');
    expect([401, 403]).toContain(res.status());
  });

  test('ids are unique in every lookup list', async () => {
    for (const k of ['categories', 'brands', 'taxClasses', 'weightUnits', 'dimensionUnits', 'units', 'barcodeTypes',
      'channels', 'locations', 'attributes', 'countries', 'industries', 'industryFields'])
      expect(unique(f[k]), `duplicate ids in ${k}`).toBe(true);
  });

  test('category tree is consistent (parent exists, parentName matches)', async () => {
    const byId = new Map<string, any>(f.categories.map((c: any) => [c.id, c]));
    for (const c of f.categories) {
      if (c.parentCategoryId === null) { expect(c.parentName).toBeNull(); continue; }
      const parent = byId.get(c.parentCategoryId);
      expect(parent, `${c.name}: parent ${c.parentCategoryId} missing`).toBeTruthy();
      expect(c.parentName, c.name).toBe(parent.name);
    }
  });

  test('category names are unique within the same parent', async () => {
    const seen = new Set<string>();
    for (const c of f.categories) {
      const k = `${c.parentCategoryId}|${c.name.toLowerCase()}`;
      expect(seen.has(k), `duplicate category "${c.name}"`).toBe(false);
      seen.add(k);
    }
  });

  test('brand names are unique', async () => {
    const lower = f.brands.map((b: any) => b.name.toLowerCase());
    expect(new Set(lower).size).toBe(lower.length);
  });

  test('tax config is valid', async () => {
    const def = f.taxClasses.find((t: any) => t.id === f.tax.defaultTaxClassId);
    expect(def, 'defaultTaxClassId must exist in taxClasses').toBeTruthy();
    for (const t of f.taxClasses) {
      expect(t.rate).toBeGreaterThanOrEqual(0);
      expect(t.rate).toBeLessThanOrEqual(1);
      expect(typeof t.pricesIncludeTax).toBe('boolean');
    }
  });

  test('units: exactly one default, positive factors, valid kinds', async () => {
    expect(f.units.filter((u: any) => u.isDefault)).toHaveLength(1);
    const kinds = ['count', 'weight', 'volume', 'length', 'pack'];
    for (const u of f.units) {
      expect(kinds, u.name).toContain(u.kind);
      if (u.factor !== null) expect(u.factor, u.name).toBeGreaterThan(0);
      if (u.kind !== 'pack') expect(u.factor, `${u.name} needs a factor`).not.toBeNull();
    }
  });

  test('locations match the logged-in account', async () => {
    const acc = s.account.locations.map((l: any) => l.id).sort();
    expect(f.locations.map((l: any) => l.id).sort()).toEqual(acc);
    expect(f.locations.filter((l: any) => l.isPrimary)).toHaveLength(1);
  });

  test('industry matches the account and is in industries', async () => {
    expect(f.industry.id).toBe(s.account.industry.id);
    expect(f.industry.capabilities).toEqual(s.account.industry.capabilities);
    expect(f.industries.map((i: any) => i.id)).toContain(f.industry.id);
  });

  test('industry capabilities all exist in options.capabilities', async () => {
    const known = f.options.capabilities.map((c: any) => c.value);
    for (const i of f.industries)
      for (const c of i.capabilities) expect(known, `${i.code}: unknown capability ${c}`).toContain(c);
  });

  test('industryFields belong to the current industry and are well-formed', async () => {
    for (const x of f.industryFields) {
      expect(x.industryId).toBe(f.industry.id);
      expect(['text', 'textarea', 'select', 'check', 'number', 'date']).toContain(x.dataType);
      if (x.dataType === 'select') expect(x.options.length, x.key).toBeGreaterThan(0);
    }
    expect(unique(f.industryFields, 'key'), 'duplicate field keys').toBe(true);
  });

  test('tabs: unique codes, capability tabs reference real capabilities', async () => {
    expect(unique(f.tabs, 'code')).toBe(true);
    const known = f.options.capabilities.map((c: any) => c.value);
    for (const t of f.tabs) {
      expect(['product', 'variant']).toContain(t.level);
      expect(t.sections.length, t.code).toBeGreaterThan(0);
      if (t.capability) expect(known, t.code).toContain(t.capability);
    }
  });

  test('every option list is non-empty with unique values and labels', async () => {
    for (const [name, list] of Object.entries<any[]>(f.options)) {
      expect(list.length, name).toBeGreaterThan(0);
      if (typeof list[0] === 'object') {
        expect(new Set(list.map(x => x.value)).size, `${name} values`).toBe(list.length);
        for (const x of list) expect(String(x.label).length, name).toBeGreaterThan(0);
      }
    }
  });

  test('size attribute values have unique, sequential order', async () => {
    for (const a of f.attributes) {
      const orders = a.values.map((v: any) => v.listOrder);
      expect(orders).toEqual([...orders].sort((x, y) => x - y));
      expect(new Set(a.values.map((v: any) => v.value)).size, a.name).toBe(a.values.length);
    }
  });
});
