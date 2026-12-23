test.skip(true, 'Registration API tests are disabled: they send OTPs and may create persistent UAT businesses.');
import { test, expect, request, APIRequestContext } from '@playwright/test';
import { API, createSession, disposeSession, Session, decodeJwt, creds } from './api-helpers';

let anon: APIRequestContext;
let s: Session;
let form: any;

test.beforeAll(async () => {
  anon = await request.newContext({ baseURL: API, ignoreHTTPSErrors: true });
  s = await createSession();
  const r = await anon.get('/api/form-data/registration');
  form = r.ok() ? await r.json() : null;
});
test.afterAll(async () => { await anon.dispose(); await disposeSession(s); });

const unique = (a: any[], k = 'id') => new Set(a.map(x => x[k])).size === a.length;
const is4xx = (n: number) => n >= 400 && n < 500;

test.describe('GET /api/form-data/registration', () => {
  test('is public (no token needed) and returns the three lookups', async () => {
    const r = await anon.get('/api/form-data/registration');
    expect(r.status()).toBe(200);
    const b = await r.json();
    for (const k of ['industries', 'countries', 'locationCounts']) expect(Array.isArray(b[k]) && b[k].length, k).toBeGreaterThan(0);
  });

  test('ids and names are unique', async () => {
    for (const k of ['industries', 'countries', 'locationCounts']) {
      expect(unique(form[k]), `${k} ids`).toBe(true);
      expect(unique(form[k], 'name'), `${k} names`).toBe(true);
    }
  });

  test('industries match the product form-data industries', async () => {
    const p = await (await s.ctx.get('/api/form-data/product')).json();
    const a = form.industries.map((i: any) => `${i.id}|${i.name}`).sort();
    const b = p.industries.map((i: any) => `${i.id}|${i.name}`).sort();
    expect(a).toEqual(b);
  });

  test('country rules are valid', async () => {
    for (const c of form.countries) {
      expect(c.code, c.name).toMatch(/^[A-Z]{2}$/);
      expect(c.currencyCode, c.name).toMatch(/^[A-Z]{3}$/);
      expect(c.businessNumberLabel.length, c.name).toBeGreaterThan(0);
      if (c.businessNumberDigits !== null) expect(Number.isInteger(c.businessNumberDigits) && c.businessNumberDigits > 0, c.name).toBe(true);
    }
    const au = form.countries.find((c: any) => c.code === 'AU');
    expect(au.businessNumberLabel).toBe('ABN');
    expect(au.businessNumberDigits).toBe(11);
    expect(au.currencyCode).toBe('AUD');
  });

  test('countries in registration exist in product form-data', async () => {
    const p = await (await s.ctx.get('/api/form-data/product')).json();
    const ids = new Set(p.countries.map((c: any) => c.id));
    for (const c of form.countries) expect(ids.has(c.id), c.name).toBe(true);
  });
});

test.describe('POST /api/account/register/email (validation only - sends no mail)', () => {
  const bad: [string, any][] = [
    ['empty email', { email: '' }], ['no body fields', {}], ['null email', { email: null }],
    ['no @', { email: 'abc' }], ['no domain', { email: 'a@' }], ['no local part', { email: '@b.com' }],
    ['domain missing top-level domain', { email: 'user@localhost' }], ['empty domain label', { email: 'user@.example.com' }],
    ['space in email', { email: 'a b@c.com' }], ['too long', { email: 'a'.repeat(300) + '@x.com' }],
    ['sql injection', { email: "' OR 1=1 --@x.com" }], ['script', { email: '<script>alert(1)</script>@x.com' }],
  ];
  for (const [name, body] of bad) {
    test(`rejects: ${name}`, async () => {
      const r = await anon.post('/api/account/register/email', { data: body });
      expect(is4xx(r.status()), `status ${r.status()} ${await r.text()}`).toBe(true);
    });
  }

  test('duplicate email for the configured UAT account is rejected', async () => {
    const r = await anon.post('/api/account/register/email', { data: { email: creds().email } });
    expect(is4xx(r.status()), `duplicate email should be rejected; status ${r.status()}`).toBe(true);
  });
});

test.describe('POST /api/account/register/verify (validation)', () => {
  const bad: [string, any][] = [
    ['wrong code, unknown email', { email: 'nobody-xyz@example.com', code: '000000' }],
    ['empty code', { email: 'nobody-xyz@example.com', code: '' }],
    ['letters in code', { email: 'nobody-xyz@example.com', code: 'abcdef' }],
    ['too short', { email: 'nobody-xyz@example.com', code: '1' }],
    ['too long', { email: 'nobody-xyz@example.com', code: '1'.repeat(60) }],
    ['missing email', { code: '123456' }], ['missing code', { email: 'nobody-xyz@example.com' }],
    ['empty body', {}],
  ];
  for (const [name, body] of bad) {
    test(`rejects: ${name}`, async () => {
      const r = await anon.post('/api/account/register/verify', { data: body });
      expect(is4xx(r.status()), `status ${r.status()} ${await r.text()}`).toBe(true);
      expect(await r.text()).not.toContain('registrationToken');
    });
  }
});

test.describe('POST /api/account/register (token protection)', () => {
  const payload = () => ({
    fullName: 'AUTO Tester', password: 'Test@12345', businessName: 'AUTO Biz', tradingName: 'AUTO Biz',
    businessNumber: '43212345611', phone: '432123456',
    industryId: form.industries[0].id, locationCountId: form.locationCounts[0].id, countryId: form.countries[0].id,
    locationName: 'AUTO Location', locationPhone: '432123456', street: '1 Test St', suburb: 'Bondi', state: 'VIC', postcode: '3123',
  });

  test('no token is rejected', async () => {
    const r = await anon.post('/api/account/register', { data: payload() });
    expect(is4xx(r.status()), await r.text()).toBe(true);
  });

  test('garbage token is rejected', async () => {
    const r = await anon.post('/api/account/register', { data: { ...payload(), registrationToken: 'not.a.token' } });
    expect(is4xx(r.status()), await r.text()).toBe(true);
  });

  test('a login access token cannot be used as a registration token', async () => {
    const r = await anon.post('/api/account/register', { data: { ...payload(), registrationToken: s.token } });
    expect(is4xx(r.status()), `status ${r.status()}`).toBe(true);
    expect(await r.text()).not.toContain('accessToken');
  });

  test('login token claims differ from registration token purpose', async () => {
    expect(decodeJwt(s.token).purpose).toBe('access');
  });

  test('empty body is rejected, never 5xx', async () => {
    const r = await anon.post('/api/account/register', { data: {} });
    expect(is4xx(r.status())).toBe(true);
  });
});
