import { test, expect, request } from '@playwright/test';
import fs from 'fs';

const API_URL =
  process.env.API_URL || 'https://uatretailadmin.posapt.au';
const STATE = '.auth/user.json';

test('saved authentication state accesses permitted product API', async () => {
  test.skip(!fs.existsSync(STATE), 'Saved authentication state is unavailable.');

  const api = await request.newContext({
    baseURL: API_URL,
    storageState: STATE,
    extraHTTPHeaders: {
      Accept: 'application/json',
    },
  });

  try {
    const response = await api.get('/api/product');

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toBeTruthy();
    expect(typeof body).toBe('object');
  } finally {
    await api.dispose();
  }
});

test('invalid empty authentication state cannot access account API', async () => {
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
