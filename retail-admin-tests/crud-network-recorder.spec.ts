import { test } from '@playwright/test';
import fs from 'fs';
import path from 'path';

test('ALL MODULES - capture real CRUD API contracts', async ({ page }) => {
  test.setTimeout(20 * 60 * 1000);

  const dir = 'test-results';
  fs.mkdirSync(dir, { recursive: true });

  const file = path.join(dir, 'all-modules-crud-network.jsonl');
  fs.writeFileSync(file, '');

  function redact(value: any): any {
    if (Array.isArray(value)) return value.map(redact);

    if (value && typeof value === 'object') {
      const result: any = {};
      for (const [key, item] of Object.entries(value)) {
        result[key] = /password|token|secret|authorization|cookie|email|phone|mobile|address/i.test(key)
          ? '[REDACTED]'
          : redact(item);
      }
      return result;
    }

    return value;
  }

  function write(entry: any) {
    fs.appendFileSync(file, JSON.stringify({
      capturedAt: new Date().toISOString(),
      ...entry
    }) + '\n');
  }

  page.on('request', request => {
    if (!request.url().includes('/api/')) return;

    let body: any = request.postData();

    if (body) {
      try {
        body = redact(JSON.parse(body));
      } catch {
        body = body.slice(0, 10000);
      }
    }

    write({
      event: 'REQUEST',
      method: request.method(),
      url: request.url(),
      resourceType: request.resourceType(),
      body
    });
  });

  page.on('response', async response => {
    if (!response.url().includes('/api/')) return;

    let body: any = null;

    try {
      const text = await response.text();
      if (text.length <= 50000) {
        try {
          body = redact(JSON.parse(text));
        } catch {
          body = text.slice(0, 10000);
        }
      } else {
        body = '[Response too large: ' + text.length + ' characters]';
      }
    } catch {
      body = '[Response body unavailable]';
    }

    write({
      event: 'RESPONSE',
      method: response.request().method(),
      url: response.url(),
      status: response.status(),
      body
    });
  });

  page.on('requestfailed', request => {
    if (!request.url().includes('/api/')) return;

    write({
      event: 'REQUEST_FAILED',
      method: request.method(),
      url: request.url(),
      error: request.failure()?.errorText
    });
  });

  page.on('pageerror', error => {
    write({ event: 'PAGE_ERROR', message: error.message });
  });

  console.log('\n[CRUD RECORDER] Opening POSAPT UAT...');
  await page.goto('https://uatretailadmin.posapt.au', {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });

  console.log('\n[CRUD RECORDER] Chrome is ready.');
  console.log('[CRUD RECORDER] If required, sign in manually.');
  console.log('[CRUD RECORDER] Capture window: 15 minutes.');
  console.log('[CRUD RECORDER] Output: ' + file);

  console.log('\nPerform the following through the UI:');
  console.log('1. Brands: create and edit one QA test brand.');
  console.log('2. Categories: create and edit one QA test category.');
  console.log('3. Customers: create and edit one QA test customer.');
  console.log('4. Suppliers: create and edit one QA test supplier.');
  console.log('5. Promotions: create and edit one QA test promotion.');
  console.log('6. Roles: inspect custom-role creation/editing only.');
  console.log('\nUse QA-AUTOMATION-20261223 in test record names.');
  console.log('Do not edit system roles or existing business records.');
  console.log('Do not delete the test records during this capture.');

  await page.waitForTimeout(15 * 60 * 1000);

  console.log('\n[CRUD RECORDER] Capture window completed.');
  console.log('[CRUD RECORDER] Saved: ' + file);
});
