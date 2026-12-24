import { APIRequestContext, request } from '@playwright/test';

export const API = process.env.API_URL || 'https://uatretailadmin.posapt.au';

export function creds() {
  const email = process.env.USER_EMAIL;
  const password = process.env.USER_PASSWORD;
  if (!email || !password) throw new Error('Set USER_EMAIL and USER_PASSWORD in .env');
  return { email, password, deviceToken: process.env.DEVICE_TOKEN };
}

export function assertSafeMethod(method: string) {
  const verb = method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(verb)) return;
  throw new Error(`Blocked ${verb}: non-read requests are disabled outside the product-only lifecycle suite.`);
}

export function assertProductMutation(method: string) {
  const verb = method.toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(verb))
    throw new Error(`Unsupported product mutation method: ${verb}`);
  if (process.env.ALLOW_PRODUCT_MUTATIONS !== 'true' || process.env.RUN_PRODUCT_LIFECYCLE !== 'true')
    throw new Error(`Blocked product ${verb}: run the guarded product-only lifecycle command after confirming disposable UAT data and cleanup.`);
  const collection = process.env.PRODUCT_COLLECTION_PATH;
  const item = process.env.PRODUCT_ITEM_PATH;
  const idPath = process.env.PRODUCT_ID_PATH;
  if (!collection || !/^\/api\/product(?:\/|$)/.test(collection) || !item || !/^\/api\/product\/.*\{id\}/.test(item) || !idPath)
    throw new Error('Product mutation paths and PRODUCT_ID_PATH must match the confirmed UAT API contract.');
  return { collection, item, idPath };
}

export async function loginRaw(ctx: APIRequestContext, data: Record<string, unknown> = creds()) {
  return ctx.post('/api/account/login', { data });
}

export interface Session {
  ctx: APIRequestContext;
  anon: APIRequestContext;
  token: string;
  account: any;
  authMode: 'login' | 'api-token' | 'custom-header';
}

/** Logs in via the API and returns an authenticated + an anonymous request context. */
export async function createSession(): Promise<Session> {
  const anon = await request.newContext({ baseURL: API, ignoreHTTPSErrors: true });
  const providedHeaders: Record<string, string> = {};
  if (process.env.API_TOKEN) providedHeaders.Authorization = `Bearer ${process.env.API_TOKEN}`;
  if (process.env.API_AUTH_HEADER && process.env.API_AUTH_VALUE)
    providedHeaders[process.env.API_AUTH_HEADER] = process.env.API_AUTH_VALUE;

  if (Object.keys(providedHeaders).length) {
    const authMode = process.env.API_TOKEN ? 'api-token' : 'custom-header';
    const ctx = await request.newContext({
      baseURL: API,
      ignoreHTTPSErrors: true,
      extraHTTPHeaders: providedHeaders,
    });
    const res = await ctx.get('/api/account/me');
    if (!res.ok()) {
      await ctx.dispose();
      await anon.dispose();
      throw new Error(`Provided API authentication failed: ${res.status()} ${await res.text()}`);
    }
    return { ctx, anon, token: process.env.API_TOKEN || '', account: await res.json(), authMode };
  }

  const res = await loginRaw(anon);
  if (!res.ok()) throw new Error(`API login failed: ${res.status()} ${await res.text()}`);
  const body = await res.json();
  const token: string = body.login.accessToken;
  const ctx = await request.newContext({
    baseURL: API,
    ignoreHTTPSErrors: true,
    extraHTTPHeaders: { Authorization: `Bearer ${token}` },
  });
  return { ctx, anon, token, account: body.login.account, authMode: 'login' };
}

export async function disposeSession(s?: Session) {
  await s?.ctx.dispose();
  await s?.anon.dispose();
}

export function decodeJwt(token: string): Record<string, any> {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
}

export function extractId(body: any): string | undefined {
  return body?.id ?? body?.data?.id ?? body?.result?.id ?? body?.value?.id;
}

