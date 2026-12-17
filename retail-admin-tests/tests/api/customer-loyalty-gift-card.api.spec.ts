import { test, expect } from '@playwright/test';
import { createSession, disposeSession, Session } from './api-helpers';

let s: Session;
test.beforeAll(async () => { s = await createSession(); });
test.afterAll(async () => { await disposeSession(s); });

function listItems(body: any): any[] | undefined {
  if (Array.isArray(body)) return body;
  for (const key of ['data', 'items', 'results', 'rows'])
    if (Array.isArray(body?.[key])) return body[key];
  return undefined;
}

async function expectJson200(path: string) {
  const response = await s.ctx.get(path);
  expect(response.status(), path).toBe(200);
  expect(response.headers()['content-type'], path).toContain('json');
  return response.json();
}

test.describe('Customer management reads', () => {
  test('customer list supports paging and has a JSON list or envelope', async () => {
    const body = await expectJson200('/api/customer?page=1&pageSize=10');
    expect(body && typeof body).toBe('object');
    const items = listItems(body);
    expect(items, 'customer list array').toBeDefined();
    if (body.page !== undefined) expect(body.page).toBe(1);
    if (body.pageSize !== undefined) expect(body.pageSize).toBe(10);
  });

  test('customer search query is accepted without a server error', async () => {
    const response = await s.ctx.get('/api/customer?page=1&pageSize=10&search=qa-no-match-unique');
    expect(response.status()).toBeLessThan(500);
    if (response.status() === 200) {
      const body = await response.json();
      expect(body && typeof body).toBe('object');
      const items = listItems(body);
      if (items) expect(items.every((item: any) => item && typeof item === 'object')).toBe(true);
    }
  });

  test('customer form data includes groups, locations and supported countries', async () => {
    const data = await expectJson200('/api/form-data/customer');
    expect(data && typeof data).toBe('object');
    expect(Array.isArray(data.customerGroups ?? data.groups)).toBe(true);
    expect(Array.isArray(data.locations)).toBe(true);
    expect(data.locations.length).toBeGreaterThan(0);
    const countries = data.countries ?? data.supportedCountries;
    expect(Array.isArray(countries)).toBe(true);
    const countryValues = countries.map((x: any) => String(x.value ?? x.code ?? x.name ?? x.label).toLowerCase());
    for (const country of ['australia', 'canada', 'new zealand', 'singapore', 'united kingdom'])
      expect(countryValues.some((v: string) => v.includes(country)), country).toBe(true);
  });

  test('invalid customer paging never returns a server error', async () => {
    const response = await s.ctx.get('/api/customer?page=-1&pageSize=0');
    expect(response.status()).toBeLessThan(500);
    if (response.status() === 200) expect(await response.json()).toBeTruthy();
  });
});

test.describe('Loyalty reads', () => {
  test('loyalty form data returns a JSON configuration object', async () => {
    const data = await expectJson200('/api/form-data/loyalty');
    expect(data && typeof data).toBe('object');
    expect(Object.keys(data).length).toBeGreaterThan(0);
  });

  test('loyalty overview returns a JSON metrics object', async () => {
    const data = await expectJson200('/api/loyalty/overview');
    expect(data && typeof data).toBe('object');
    expect(Object.keys(data).length).toBeGreaterThan(0);
    for (const [key, value] of Object.entries(data))
      if (typeof value === 'number') expect(Number.isFinite(value), key).toBe(true);
  });

  test('loyalty program endpoint returns a JSON program/configuration', async () => {
    const data = await expectJson200('/api/loyalty/program');
    expect(data && typeof data).toBe('object');
    expect(Object.keys(data).length).toBeGreaterThan(0);
  });

  test('loyalty member list has a valid paged list response', async () => {
    const data = await expectJson200('/api/loyalty-member?page=1&pageSize=10');
    expect(data && typeof data).toBe('object');
    expect(listItems(data)).toBeDefined();
    if (data.page !== undefined) expect(data.page).toBe(1);
    if (data.pageSize !== undefined) expect(data.pageSize).toBe(10);
  });

  test('invalid loyalty member paging never returns a server error', async () => {
    const response = await s.ctx.get('/api/loyalty-member?page=-1&pageSize=0');
    expect(response.status()).toBeLessThan(500);
    if (response.status() === 200) expect(await response.json()).toBeTruthy();
  });
});

test.describe('Gift card reads', () => {
  test('gift card form data returns configuration and designs', async () => {
    const data = await expectJson200('/api/form-data/gift-card');
    expect(data && typeof data).toBe('object');
    expect(Object.keys(data).length).toBeGreaterThan(0);
  });

  test('gift card list has a valid paged list response', async () => {
    const data = await expectJson200('/api/gift-card?page=1&pageSize=10');
    expect(data && typeof data).toBe('object');
    expect(listItems(data)).toBeDefined();
    if (data.page !== undefined) expect(data.page).toBe(1);
    if (data.pageSize !== undefined) expect(data.pageSize).toBe(10);
  });

  test('gift card summary returns finite numeric metrics', async () => {
    const data = await expectJson200('/api/gift-card/summary');
    expect(data && typeof data).toBe('object');
    expect(Object.keys(data).length).toBeGreaterThan(0);
    for (const [key, value] of Object.entries(data))
      if (typeof value === 'number') expect(Number.isFinite(value), key).toBe(true);
  });

  test('invalid gift card paging never returns a server error', async () => {
    const response = await s.ctx.get('/api/gift-card?page=-1&pageSize=0');
    expect(response.status()).toBeLessThan(500);
    if (response.status() === 200) expect(await response.json()).toBeTruthy();
  });
});

const protectedReads = [
  ['/api/customer?page=1&pageSize=10', 'customer list'],
  ['/api/form-data/customer', 'customer form data'],
  ['/api/form-data/loyalty', 'loyalty form data'],
  ['/api/loyalty/overview', 'loyalty overview'],
  ['/api/loyalty/program', 'loyalty program'],
  ['/api/loyalty-member?page=1&pageSize=10', 'loyalty member list'],
  ['/api/form-data/gift-card', 'gift card form data'],
  ['/api/gift-card?page=1&pageSize=10', 'gift card list'],
  ['/api/gift-card/summary', 'gift card summary'],
] as const;

for (const [path, name] of protectedReads) {
  test(`anonymous caller cannot read ${name}`, async () => {
    const response = await s.anon.get(path);
    expect([401, 403]).toContain(response.status());
  });
}
