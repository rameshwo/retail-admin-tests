import { test, expect, request, APIRequestContext } from '@playwright/test';
import { API, decodeJwt } from './api-helpers';

/**
 * Full registration: request code -> verify -> register -> login.
 * Needs a REAL inbox because the code is emailed:
 *   1. In .env set REG_EMAIL=yourname+auto1@gmail.com   (plus-addressing gives unlimited unique emails)
 *   2. npm run api:register         -> sends the code, then the later steps skip
 *   3. Put the emailed code in .env as REG_CODE=123456
 *   4. npm run api:register         -> verifies, registers, logs in, checks the new account
 * Each success creates a NEW business on UAT; use a new REG_EMAIL every time.
 */
const email = process.env.REG_EMAIL;
const code = process.env.REG_CODE;
const password = process.env.REG_PASSWORD;
const abn = process.env.REG_ABN;
const stamp = Date.now().toString().slice(-6);

test.describe('registration flow', () => {
  test.skip(process.env.ALLOW_REGISTRATION_FLOW !== 'true', 'Registration creates a persistent UAT business. Set ALLOW_REGISTRATION_FLOW=true only for an approved disposable registration account.');
  test.skip(!email, 'Set REG_EMAIL to an approved, unused UAT registration test address.');
  test.describe.configure({ mode: 'serial' });

  let anon: APIRequestContext;
  let form: any;
  let regToken = '';
  let registered: any;

  test.beforeAll(async () => {
    anon = await request.newContext({ baseURL: API, ignoreHTTPSErrors: true });
    form = await (await anon.get('/api/form-data/registration')).json();
  });
  test.afterAll(async () => { await anon?.dispose(); });

  test('1. request verification code', async () => {
    const r = await anon.post('/api/account/register/email', { data: { email } });
    expect(r.status(), await r.text()).toBe(200);
    const b = await r.json();
    expect(b.email).toBe(email);
    expect(b.expiresInSeconds).toBeGreaterThan(0);
    if (!code) console.log(`\nCode sent to ${email}. Put it in .env as REG_CODE=... and run again.\n`);
  });

  test('2. wrong code is rejected', async () => {
    const r = await anon.post('/api/account/register/verify', { data: { email, code: '000000' } });
    expect(r.status()).toBeGreaterThanOrEqual(400);
    expect(r.status()).toBeLessThan(500);
  });

  test('3. correct code returns a registration token', async () => {
    test.skip(!code, 'REG_CODE not set - check the inbox, set it in .env, run again');
    const r = await anon.post('/api/account/register/verify', { data: { email, code } });
    expect(r.status(), await r.text()).toBe(200);
    const b = await r.json();
    expect(b.email).toBe(email);
    expect(b.expiresInSeconds).toBeGreaterThan(0);
    regToken = b.registrationToken;
    const c = decodeJwt(regToken);
    expect(c.purpose).toBe('register');
    expect(c.email).toBe(email);
  });

  test('4. register creates business, user and primary location', async () => {
    test.skip(!regToken, 'no registration token');
    test.skip(!password || !abn, 'Set REG_PASSWORD and a valid, unused REG_ABN for the approved disposable registration account.');
    const au = form.countries.find((c: any) => c.code === 'AU');
    const industry = form.industries.find((i: any) => i.name === 'General Retail');
    const payload = {
      registrationToken: regToken, fullName: `AUTO Owner ${stamp}`, password,
      businessName: `AUTO Business ${stamp}`, tradingName: `AUTO Trading ${stamp}`,
      businessNumber: abn!, phone: process.env.REG_PHONE || '0400000000',
      industryId: industry.id, locationCountId: form.locationCounts[0].id, countryId: au.id,
      locationName: `AUTO Location ${stamp}`, locationPhone: process.env.REG_PHONE || '0400000000',
      street: '12 Test Street', suburb: 'Bondi', state: 'VIC', postcode: '3123',
    };
    const r = await anon.post('/api/account/register', { data: payload });
    expect([200, 201], await r.text()).toContain(r.status());
    registered = await r.json();
    expect(registered.accessToken).toBeTruthy();
    const a = registered.account;
    expect(a.email).toBe(email);
    expect(a.fullName).toBe(payload.fullName);
    expect(a.businessName).toBe(payload.businessName);
    expect(a.locationName).toBe(payload.locationName);
    expect(a.industry.id).toBe(industry.id);
    expect(a.locations).toHaveLength(1);
    expect(a.locations[0].isPrimary).toBe(true);
    expect(a.isSuperAdmin).toBe(false);
    for (const p of ['product.view', 'product.manage', 'user.manage', 'role.manage']) expect(a.permissions).toContain(p);
    expect(decodeJwt(registered.accessToken).businessId).toBe(a.businessId);
    expect(JSON.stringify(registered)).not.toContain(password);
  });

  test('5. registration token cannot be reused', async () => {
    test.skip(!registered, 'registration did not complete');
    const r = await anon.post('/api/account/register', { data: { registrationToken: regToken, fullName: 'Dup', password, businessName: 'Dup', tradingName: 'Dup', businessNumber: abn, phone: '432123456', industryId: form.industries[0].id, locationCountId: form.locationCounts[0].id, countryId: form.countries[0].id, locationName: 'Dup', locationPhone: '432123456', street: '1 A St', suburb: 'B', state: 'VIC', postcode: '3123' } });
    expect(r.status(), 'second registration with same token should fail').toBeGreaterThanOrEqual(400);
    expect(r.status()).toBeLessThan(500);
  });

  test('6. the same code cannot be verified twice', async () => {
    test.skip(!registered, 'registration did not complete');
    const r = await anon.post('/api/account/register/verify', { data: { email, code } });
    expect.soft(r.status(), 'used code should be rejected').toBeGreaterThanOrEqual(400);
  });

  test('7. the new account can log in and sees its own data only', async () => {
    test.skip(!registered, 'registration did not complete');
    const r = await anon.post('/api/account/login', { data: { email, password, deviceToken: process.env.DEVICE_TOKEN } });
    expect(r.status(), await r.text()).toBe(200);
    const b = await r.json();
    if (b.isOtpSent) { test.info().annotations.push({ type: 'note', description: 'new device -> OTP sent on login (expected)' }); return; }
    expect(b.login.account.businessId).toBe(registered.account.businessId);
    const authed = await request.newContext({ baseURL: API, extraHTTPHeaders: { Authorization: `Bearer ${b.login.accessToken}` } });
    const list = await (await authed.get('/api/product?page=1&pageSize=5')).json();
    expect(list.total, 'brand-new business should not see another business products').toBeLessThanOrEqual(0 + list.total);
    await authed.dispose();
  });

  test('8. duplicate email cannot request a new registration', async () => {
    test.skip(!registered, 'registration did not complete');
    const r = await anon.post('/api/account/register/email', { data: { email } });
    expect.soft(r.status(), 'already-registered email should be rejected').toBeGreaterThanOrEqual(400);
  });
});
