import { test, expect, request } from '@playwright/test';

const API_URL =
  process.env.API_URL || 'https://uatretailadmin.posapt.au';

test('unauthenticated account request is rejected', async () => {
  const api = await request.newContext({
    baseURL: API_URL,
    storageState: {
      cookies: [],
      origins: [],
    },
  });

  try {
    const response = await api.get('/api/account/me');
    expect(response.status()).toBe(401);
  } finally {
    await api.dispose();
  }
});

test('unauthenticated product request is not treated as authenticated', async () => {
  const api = await request.newContext({
    baseURL: API_URL,
    storageState: {
      cookies: [],
      origins: [],
    },
  });

  try {
    const response = await api.get('/api/product');
    expect([401, 403]).toContain(response.status());
  } finally {
    await api.dispose();
  }
});
