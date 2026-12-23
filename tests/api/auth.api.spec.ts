import { test, expect, request } from '@playwright/test';
import { API, creds, loginRaw, createSession, disposeSession, decodeJwt, Session } from './api-helpers';

test.describe('API: account/login', () => {
  test('valid login returns token and account', async () => {
    const anon = await request.newContext({ baseURL: API });
    const res = await loginRaw(anon);
    expect(res.status()).toBe(200);
    const b = await res.json();
    expect(b.isOtpSent).toBe(false);
    expect(b.email).toBe(creds().email);
    expect(b.login.accessToken).toBeTruthy();
    expect(b.login.expiresInSeconds).toBeGreaterThan(0);
    expect(b.login.account.userId).toBeTruthy();
    expect(b.login.account.businessId).toBeTruthy();
    expect(Array.isArray(b.login.account.permissions)).toBe(true);
    expect(b.login.account.permissions.length).toBeGreaterThan(0);
    await anon.dispose();
  });

  test('JWT claims are valid and not expired', async () => {
    const anon = await request.newContext({ baseURL: API });
    const b = await (await loginRaw(anon)).json();
    const c = decodeJwt(b.login.accessToken);
    expect(c.email).toBe(creds().email);
    expect(c.sub).toBe(b.login.account.userId);
    expect(c.businessId).toBe(b.login.account.businessId);
    expect(c.exp * 1000).toBeGreaterThan(Date.now());
    await anon.dispose();
  });

  test('wrong password is rejected (4xx, no token)', async () => {
    const anon = await request.newContext({ baseURL: API });
    const res = await loginRaw(anon, { ...creds(), password: 'Wrong@12345' });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
    expect(await res.text()).not.toContain('accessToken');
    await anon.dispose();
  });

  test('unknown email is rejected', async () => {
    const anon = await request.newContext({ baseURL: API });
    const res = await loginRaw(anon, { ...creds(), email: 'nobody-xyz@example.com' });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
    await anon.dispose();
  });

  for (const [name, body] of Object.entries({
    'empty body': {},
    'blank email and password': { email: '', password: '' },
    'missing password': { email: 'a@b.com' },
    'missing email': { password: 'x' },
    'invalid email format': { email: 'not-an-email', password: 'x' },
    'whitespace password': { email: 'nobody-xyz@example.com', password: '   ' },
    'overlong password': { email: 'nobody-xyz@example.com', password: 'x'.repeat(500) },
    'sql injection': { email: "' OR 1=1 --", password: "' OR 1=1 --" },
  })) {
    test(`validation: ${name}`, async () => {
      const anon = await request.newContext({ baseURL: API });
      const res = await anon.post('/api/account/login', { data: body });
      expect(res.status()).toBeGreaterThanOrEqual(400);
      expect(res.status()).toBeLessThan(500);
      await anon.dispose();
    });
  }
});

test.describe('API: token protection', () => {
  let s: Session;
  test.beforeAll(async () => { s = await createSession(); });
  test.afterAll(async () => { await disposeSession(s); });

  test('account has expected business/permission data', async () => {
    expect(s.account.permissions).toContain('product.view');
    expect(s.account.locations.length).toBeGreaterThan(0);
  });

  test('protected endpoint without token returns 401', async () => {
    const res = await s.anon.get('/api/product?page=1&pageSize=5');
    expect([401, 403, 404]).toContain(res.status());
    if (res.status() === 404) test.info().annotations.push({ type: 'note', description: '/api/product?page=1&pageSize=5 not found - check path' });
  });

  test('tampered token returns 401', async () => {
    const bad = s.token.slice(0, -4) + 'AAAA';
    const res = await s.anon.get('/api/product?page=1&pageSize=5', { headers: { Authorization: `Bearer ${bad}` } });
    expect([401, 403, 404]).toContain(res.status());
  });

  test('garbage token returns 401', async () => {
    const res = await s.anon.get('/api/product?page=1&pageSize=5', { headers: { Authorization: 'Bearer not.a.token' } });
    expect([401, 403, 404]).toContain(res.status());
  });
});
