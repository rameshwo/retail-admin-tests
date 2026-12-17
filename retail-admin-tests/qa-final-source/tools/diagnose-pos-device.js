require('dotenv/config');
const { request } = require('@playwright/test');

const API = process.env.API_URL || 'https://uatrposapi.posapt.au';

(async () => {
  const email = process.env.USER_EMAIL;
  const password = process.env.USER_PASSWORD;

  if (!email || !password) {
    throw new Error('USER_EMAIL or USER_PASSWORD missing from .env');
  }

  const anonymous = await request.newContext({
    baseURL: API,
    ignoreHTTPSErrors: true,
    timeout: 30000
  });

  let authenticated;

  try {
    console.log('\n===== API LOGIN =====');

    const login = await anonymous.post('/api/account/login', {
      data: {
        email,
        password,
        deviceToken: process.env.DEVICE_TOKEN
      }
    });

    console.log('Login status:', login.status());

    if (!login.ok()) {
      console.log('Login response:', (await login.text()).slice(0, 3000));
      process.exitCode = 1;
      return;
    }

    const loginBody = await login.json();
    const token = loginBody?.login?.accessToken;

    if (!token) {
      console.log('Login response does not contain login.accessToken.');
      console.log(JSON.stringify(loginBody, null, 2).slice(0, 3000));
      process.exitCode = 1;
      return;
    }

    authenticated = await request.newContext({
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
      '/api/form-data/device'
    ];

    console.log('\n===== AUTHENTICATED ENDPOINT DIAGNOSTICS =====');

    for (const endpoint of endpoints) {
      console.log('\n----------------------------------------');
      console.log('GET', endpoint);

      try {
        const response = await authenticated.get(endpoint);
        const body = await response.text();

        console.log('HTTP STATUS:', response.status());
        console.log('CONTENT TYPE:', response.headers()['content-type'] || 'not provided');
        console.log('RESPONSE BODY:');
        console.log(body.slice(0, 5000) || '(empty response)');
      } catch (error) {
        console.log('REQUEST ERROR:', error.message);
      }
    }

  } finally {
    if (authenticated) await authenticated.dispose();
    await anonymous.dispose();
  }
})();
