import { test, expect } from '@playwright/test';
import fs from 'fs';
import { createSession, disposeSession, Session } from './api-helpers';

const SWAGGER_PATHS = ['/swagger/v1/swagger.json', '/swagger/swagger.json', '/openapi.json', '/api/swagger.json', '/swagger/index.html'];

// Resource names derived from the account permissions (brand.view -> brands etc.)
const CANDIDATES = [
  "brand",
  "brands",
  "category",
  "categories",
  "customer",
  "customers",
  "supplier",
  "suppliers",
  "promotion",
  "promotions",
  "role",
  "roles",
  "user",
  "users",
  "product",
  "account/me",
  "account/profile",
  "purchase-order",
  "goods-receipt",
  "supplier-invoice",
  "loyalty-program",
  "loyalty-member",
  "gift-card",
  "employee",
  "roster-shift",
  "time-entry"
];

test.describe('API discovery', () => {
  let s: Session;
  test.beforeAll(async () => { s = await createSession(); });
  test.afterAll(async () => { await disposeSession(s); });

  test('find swagger/openapi and write api-endpoints.json', async () => {
    for (const p of SWAGGER_PATHS) {
      const res = await s.anon.get(p);
      if (!res.ok()) continue;
      const ct = res.headers()['content-type'] || '';
      if (!ct.includes('json')) { console.log(`Swagger UI found at ${p} (no JSON spec at this path)`); continue; }
      const spec = await res.json();
      const endpoints: { method: string; path: string; tags: string[] }[] = [];
      for (const [path, ops] of Object.entries<any>(spec.paths || {}))
        for (const [method, op] of Object.entries<any>(ops))
          if (['get', 'post', 'put', 'patch', 'delete'].includes(method))
            endpoints.push({ method: method.toUpperCase(), path, tags: op.tags || [] });
      fs.writeFileSync('api-endpoints.json', JSON.stringify(endpoints, null, 2));
      console.log(`Swagger at ${p}: ${endpoints.length} operations -> api-endpoints.json`);
      expect(endpoints.length).toBeGreaterThan(0);
      return;
    }
    test.info().annotations.push({ type: 'note', description: 'No swagger JSON found. Use the probe test or send the endpoint list.' });
  });

  test('probe common REST paths with the token', async () => {
    const found: Record<string, number> = {};
    for (const name of CANDIDATES) {
      for (const prefix of ['/api/']) {
        const res = await s.ctx.get(`${prefix}${name}`);
        if (res.status() !== 404) found[`${prefix}${name}`] = res.status();
      }
    }
    fs.writeFileSync('api-probe.json', JSON.stringify(found, null, 2));
    console.table(found);
    for (const [p, st] of Object.entries(found)) expect(st, `${p} returned server error`).toBeLessThan(500);
  });
});
