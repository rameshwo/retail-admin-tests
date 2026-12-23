import { test } from '@playwright/test';
import fs from 'fs';
import path from 'path';

test('ALL MODULES - capture UAT CRUD API contracts', async ({ page }) => {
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
      try { body = redact(JSON.parse(body)); }
      catch { body = body.slice(0, 10000); }
    }

    write({
      event: 'REQUEST',
      method: request.method(),
      url: request.url(),
      body
    });
  });

  page.on('response', async response => {
    if (!response.url().includes('/api/')) return;
    let body: any = null;

    try {
      const raw = await response.text();
      if (raw.length <= 50000) {
        try { body = redact(JSON.parse(raw)); }
        catch { body = raw.slice(0, 10000); }
      } else {
        body = '[Response too large]';
      }
    } catch {
      body = '[Response unavailable]';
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
    if (request.url().includes('/api/')) {
      write({
        event: 'REQUEST_FAILED',
        method: request.method(),
        url: request.url(),
        error: request.failure()?.errorText
      });
    }
  });

  console.log('[UAT CRUD] Opening POSAPT...');
  await page.goto('https://uatretailadmin.posapt.au', {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });

  console.log('[UAT CRUD] Sign in if required.');
  console.log('[UAT CRUD] Capture file:', file);
  console.log('[UAT CRUD] You have 15 minutes.');

  console.log('Test modules: Brands, Categories, Customers, Suppliers, Promotions, Roles.');
  console.log('Create and edit only clearly marked disposable QA records.');
  console.log('Do not delete records during capture.');
  console.log('Do not edit existing records or system roles.');

  await page.waitForTimeout(15 * 60 * 1000);

  console.log('[UAT CRUD] Capture completed:', file);
});
