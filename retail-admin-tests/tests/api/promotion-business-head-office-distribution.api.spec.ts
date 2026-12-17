import { test, expect } from '@playwright/test';
import { createSession, disposeSession, Session } from './api-helpers';

let s: Session;
test.beforeAll(async () => { s = await createSession(); });
test.afterAll(async () => { await disposeSession(s); });

async function getJson(path: string) {
  const response = await s.ctx.get(path);
  expect(response.status(), path).toBe(200);
  expect(response.headers()['content-type'], path).toContain('json');
  return response.json();
}

test.describe('Promotions', () => {
  test('list is a valid paged envelope', async () => {
    const body = await getJson('/api/promotion?page=1&pageSize=10');
    expect(body.page).toBe(1);
    expect(body.pageSize).toBe(10);
    expect(typeof body.total).toBe('number');
    expect(Array.isArray(body.data)).toBe(true);
  });

  test('form data contains all 12 promotion types, statuses and scheduling options', async () => {
    const data = await getJson('/api/form-data/promotion');
    expect(data.types).toHaveLength(12);
    expect(new Set(data.types.map((x: any) => x.value)).size).toBe(12);
    expect(data.types.filter((x: any) => x.class === 'product')).toHaveLength(8);
    expect(data.types.filter((x: any) => x.class === 'order')).toHaveLength(4);
    for (const type of data.types) {
      expect(type.label).toBeTruthy();
      expect(type.description).toBeTruthy();
    }
    expect(data.statuses.map((x: any) => x.value)).toEqual(expect.arrayContaining(['draft', 'scheduled', 'active', 'paused', 'expired', 'archived']));
    expect(data.methods.map((x: any) => x.value)).toEqual(expect.arrayContaining(['automatic', 'code']));
    expect(data.rewardKinds).toHaveLength(3);
    expect(data.requirements).toHaveLength(3);
    expect(data.audiences).toHaveLength(3);
    expect(data.locationScopes).toHaveLength(4);
    expect(data.participations).toHaveLength(2);
    expect(data.fundings).toHaveLength(3);
    const channelNames = data.channels.map((x: any) => String(x.name).toLowerCase());
    expect(channelNames.some((x: string) => /pos|point of sale/.test(x))).toBe(true);
    expect(channelNames.some((x: string) => /online/.test(x))).toBe(true);
    expect(data.weekdays.map((x: any) => Number(x.value)).sort((a: number, b: number) => a - b)).toEqual([1, 2, 4, 8, 16, 32, 64]);
  });

  test('summary has non-negative active, scheduled, paused and draft counts', async () => {
    const summary = await getJson('/api/promotion/summary');
    for (const key of ['active', 'scheduled', 'paused', 'draft']) {
      expect(typeof summary[key], key).toBe('number');
      expect(summary[key], key).toBeGreaterThanOrEqual(0);
    }
  });

  test('invalid promotion paging does not cause a server error', async () => {
    const response = await s.ctx.get('/api/promotion?page=-1&pageSize=0');
    expect(response.status()).toBeLessThan(500);
    if (response.status() === 200) expect(await response.json()).toBeTruthy();
  });
});

test.describe('Business settings', () => {
  test('business form data contains countries, currencies, industries and location counts', async () => {
    const data = await getJson('/api/form-data/business');
    expect(data.countries).toHaveLength(6);
    expect(data.industries.length).toBeGreaterThan(0);
    expect(data.locationCounts.length).toBeGreaterThan(0);
    expect(new Set(data.countries.map((x: any) => x.code))).toEqual(new Set(['AU', 'GB', 'NZ', 'CA', 'SG', 'EU']));
    const au = data.countries.find((x: any) => x.code === 'AU');
    const nz = data.countries.find((x: any) => x.code === 'NZ');
    expect(au.currencyCode).toBe('AUD');
    expect(au.businessNumberDigits).toBe(11);
    expect(nz.currencyCode).toBe('NZD');
    expect(nz.businessNumberDigits).toBe(13);
    expect(data.industries.map((x: any) => x.name)).toEqual(expect.arrayContaining(['Grocery & Supermarket', 'Convenience Store']));
  });

  test('business references valid country, industry and location-count options', async () => {
    const [business, form] = await Promise.all([getJson('/api/business'), getJson('/api/form-data/business')]);
    expect(business.name).toBeTruthy();
    expect(business.countryId).toBeTruthy();
    expect(business.industryId).toBeTruthy();
    expect(business.locationCountId).toBeTruthy();
    expect(form.countries.some((x: any) => x.id === business.countryId)).toBe(true);
    expect(form.industries.some((x: any) => x.id === business.industryId)).toBe(true);
    expect(form.locationCounts.some((x: any) => x.id === business.locationCountId)).toBe(true);
    const businessName = String(business.name).toLowerCase();
    if (/(grocery|mart)/.test(businessName) && /general retail/i.test(business.industryName || '')) {
      test.info().annotations.push({ type: 'configuration-review', description: 'Business name suggests grocery/mart while industry is General Retail; confirm this is intentional.' });
    }
    if (business.countryId === form.countries.find((x: any) => x.code === 'AU')?.id && business.businessNumber) {
      expect(String(business.businessNumber).replace(/\D/g, '')).toHaveLength(11);
    }
  });
});

test.describe('Head office reads', () => {
  const lists = [
    ['/api/location?page=1&pageSize=10', 'location'],
    ['/api/company?page=1&pageSize=10', 'company'],
    ['/api/franchisee?page=1&pageSize=10', 'franchisee'],
    ['/api/location-group?page=1&pageSize=10', 'location group'],
  ] as const;

  for (const [path, resource] of lists) {
    test(`${resource} list has a valid paged response`, async () => {
      const body = await getJson(path);
      expect(body.page).toBe(1);
      expect(body.pageSize).toBe(10);
      expect(typeof body.total).toBe('number');
      expect(Array.isArray(body.data)).toBe(true);
    });
  }

  test('head-office form data has valid group, franchise and compliance options', async () => {
    const data = await getJson('/api/form-data/head-office');
    expect(Array.isArray(data.locations)).toBe(true);
    expect(Array.isArray(data.locationGroups)).toBe(true);
    expect(data.groupKinds.map((x: any) => x.value)).toEqual(expect.arrayContaining(['price_zone', 'region', 'store_format', 'franchise_group', 'custom']));
    expect(data.franchiseeStatuses.map((x: any) => x.value)).toEqual(expect.arrayContaining(['onboarding', 'active', 'suspended', 'terminated']));
    expect(data.supplyModels.map((x: any) => x.value)).toEqual(expect.arrayContaining(['head_office_only', 'head_office_and_approved', 'approved_only']));
    expect(data.complianceItems).toHaveLength(8);
    expect(new Set(data.complianceItems.map((x: any) => x.code)).size).toBe(8);
    for (const item of data.complianceItems) {
      expect(item.label).toBeTruthy();
      expect(typeof item.expires).toBe('boolean');
      expect(typeof item.optional).toBe('boolean');
    }
  });
});

test.describe('Price book reads', () => {
  test('price-book list has a valid paged response', async () => {
    const body = await getJson('/api/price-book?page=1&pageSize=10');
    expect(body.page).toBe(1);
    expect(body.pageSize).toBe(10);
    expect(typeof body.total).toBe('number');
    expect(Array.isArray(body.data)).toBe(true);
  });

  test('invalid price-book paging does not cause a server error', async () => {
    const response = await s.ctx.get('/api/price-book?page=-1&pageSize=0');
    expect(response.status()).toBeLessThan(500);
    if (response.status() === 200) expect(await response.json()).toBeTruthy();
  });
});

test.describe('Data distribution', () => {
  test('distribution form data contains location, data-type, mode, audience and state options', async () => {
    const data = await getJson('/api/form-data/distribution');
    expect(Array.isArray(data.locations)).toBe(true);
    expect(Array.isArray(data.locationGroups)).toBe(true);
    expect(data.dataTypes.map((x: any) => x.value)).toEqual(expect.arrayContaining(['categories', 'brands', 'suppliers', 'products']));
    expect(data.modes.map((x: any) => x.value)).toEqual(expect.arrayContaining(['automatic', 'manual']));
    expect(data.audiences).toHaveLength(4);
    expect(data.states.length).toBeGreaterThan(0);
    expect(data.triggers.length).toBeGreaterThan(0);
  });

  test('settings match the supplied UAT distribution policy and have consistent options', async () => {
    const settings = await getJson('/api/distribution/settings');
    expect(settings.isEnabled).toBe(true);
    expect(settings.mode).toBe('automatic');
    expect(settings.sendToNewLocations).toBe(true);
    expect(settings.types.map((x: any) => x.dataType)).toEqual(expect.arrayContaining(['categories', 'brands', 'suppliers', 'products']));
    expect(new Set(settings.types.map((x: any) => x.dataType)).size).toBe(settings.types.length);
    for (const row of settings.types) {
      for (const key of ['isEnabled', 'sendToHeadOffice', 'sendToTrading', 'sendToFranchise'])
        expect(typeof row[key], `${row.dataType}.${key}`).toBe('boolean');
    }
    const suppliers = settings.types.find((x: any) => x.dataType === 'suppliers');
    expect(suppliers.sendToFranchise).toBe(false);
    for (const type of ['categories', 'brands', 'products']) {
      const row = settings.types.find((x: any) => x.dataType === type);
      expect(row.sendToHeadOffice).toBe(true);
      expect(row.sendToTrading).toBe(true);
      expect(row.sendToFranchise).toBe(true);
    }
  });

  test('distribution overview totals and per-location counts are valid and reconcile', async () => {
    const overview = await getJson('/api/distribution/overview');
    expect(typeof overview.isEnabled).toBe('boolean');
    expect(['automatic', 'manual']).toContain(overview.mode);
    expect(overview.totals).toBeTruthy();
    for (const key of ['synced', 'pending', 'off']) {
      expect(Number.isFinite(overview.totals[key]), key).toBe(true);
      expect(overview.totals[key]).toBeGreaterThanOrEqual(0);
    }
    expect(Array.isArray(overview.locations)).toBe(true);
    expect(overview.locationsUpToDate).toBeLessThanOrEqual(overview.locations.length);
    const aggregate = { synced: 0, pending: 0, off: 0 };
    for (const location of overview.locations) {
      expect(location.counts).toBeTruthy();
      for (const key of ['synced', 'pending', 'off']) expect(Number.isFinite(location.counts[key]), key).toBe(true);
      const totalForLocation = location.counts.synced + location.counts.pending + location.counts.off;
      expect(totalForLocation).toBeGreaterThanOrEqual(0);
      for (const key of ['synced', 'pending', 'off'] as const) aggregate[key] += location.counts[key];
      expect(Array.isArray(location.types)).toBe(true);
    }
    expect(aggregate).toEqual(overview.totals);
  });
});

const anonymousReads = [
  ['/api/promotion?page=1&pageSize=10', 'promotion list'],
  ['/api/form-data/promotion', 'promotion form data'],
  ['/api/promotion/summary', 'promotion summary'],
  ['/api/business', 'business settings'],
  ['/api/form-data/business', 'business form data'],
  ['/api/location?page=1&pageSize=10', 'location list'],
  ['/api/company?page=1&pageSize=10', 'company list'],
  ['/api/franchisee?page=1&pageSize=10', 'franchisee list'],
  ['/api/location-group?page=1&pageSize=10', 'location-group list'],
  ['/api/form-data/head-office', 'head-office form data'],
  ['/api/price-book?page=1&pageSize=10', 'price-book list'],
  ['/api/form-data/distribution', 'distribution form data'],
  ['/api/distribution/settings', 'distribution settings'],
  ['/api/distribution/overview', 'distribution overview'],
] as const;

for (const [path, resource] of anonymousReads) {
  test(`anonymous caller cannot read ${resource}`, async () => {
    const response = await s.anon.get(path);
    expect([401, 403]).toContain(response.status());
  });
}
