require('dotenv/config');
const { request } = require('@playwright/test');

const API = process.env.API_URL || 'https://uatretailadmin.posapt.au';

(async () => {
  const { USER_EMAIL, USER_PASSWORD, DEVICE_TOKEN } = process.env;

  if (!USER_EMAIL || !USER_PASSWORD) {
    throw new Error('USER_EMAIL or USER_PASSWORD missing from .env');
  }

  console.log('API target:', API);

  const anon = await request.newContext({
    baseURL: API,
    ignoreHTTPSErrors: true,
    timeout: 30000
  });

  let auth;

  try {
    const login = await anon.post('/api/account/login', {
      data: {
        email: USER_EMAIL,
        password: USER_PASSWORD,
        deviceToken: DEVICE_TOKEN
      }
    });

    console.log('LOGIN STATUS:', login.status());

    if (!login.ok()) {
      console.log('LOGIN BODY:', (await login.text()).slice(0, 2000));
      process.exitCode = 1;
      return;
    }

    const loginBody = await login.json();
    const token = loginBody?.login?.accessToken;

    if (!token) throw new Error('Login response has no access token.');

    auth = await request.newContext({
      baseURL: API,
      ignoreHTTPSErrors: true,
      timeout: 30000,
      extraHTTPHeaders: {
        Authorization: `Bearer ${token}`
      }
    });

    const endpoints = [
      '/api/account/me',
      '/api/device/register?page=1&pageSize=10',
      '/api/device/pos-device?page=1&pageSize=10',
      '/api/device/printer?page=1&pageSize=10',
      '/api/form-data/device',
      '/api/device/pos-device?page=-1&pageSize=0'
    ];

    for (const endpoint of endpoints) {
      console.log('\nGET', endpoint);

      try {
        const response = await auth.get(endpoint);
        console.log('STATUS:', response.status());
        console.log('CONTENT TYPE:', response.headers()['content-type'] || 'missing');
        console.log('BODY:', (await response.text()).slice(0, 3000));
      } catch (error) {
        console.log('REQUEST ERROR:', error.message);
      }
    }
  } finally {
    if (auth) await auth.dispose();
    await anon.dispose();
  }
})().catch(error => {
  console.error('DIAGNOSTIC ERROR:', error.message);
  process.exitCode = 1;
});
