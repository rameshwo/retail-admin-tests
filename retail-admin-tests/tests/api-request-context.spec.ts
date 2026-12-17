import { test, expect, APIRequestContext } from '@playwright/test';

const API_URL =
  process.env.API_URL || 'https://uatrposapi.posapt.au';

test.describe('POSAPT APIRequestContext - read-only', () => {
  test('isolated API context can reach the UAT API', async ({ playwright }) => {
    const api = await playwright.request.newContext({
      baseURL: API_URL,
      ignoreHTTPSErrors: true,
      extraHTTPHeaders: {
        Accept: 'application/json',
      },
    });

    try {
      const response = await api.get('/api/account/me');

      // The endpoint requires authentication.
      expect(response.status()).toBe(401);
    } finally {
      await api.dispose();
    }
  });

  test('API response exposes HTTP status and headers', async ({ playwright }) => {
    const api = await playwright.request.newContext({
      baseURL: API_URL,
      ignoreHTTPSErrors: true,
      extraHTTPHeaders: {
        Accept: 'application/json',
      },
    });

    try {
      const response = await api.get('/api/account/me');

      expect(response.status()).toBe(401);
      expect(response.headers()['content-type']).toContain('application/json');

      const body = await response.json();
      expect(body).toBeTruthy();
      expect(typeof body).toBe('object');
    } finally {
      await api.dispose();
    }
  });

  test('isolated API context maintains its own cookie storage', async ({ playwright }) => {
    const api = await playwright.request.newContext({
      baseURL: API_URL,
      ignoreHTTPSErrors: true,
    });

    try {
      const cookiesBefore = await api.storageState();
      expect(Array.isArray(cookiesBefore.cookies)).toBeTruthy();

      const response = await api.get('/api/account/me');
      expect(response.status()).toBe(401);

      const cookiesAfter = await api.storageState();
      expect(Array.isArray(cookiesAfter.cookies)).toBeTruthy();
    } finally {
      await api.dispose();
    }
  });
});
