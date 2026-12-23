import { test } from '@playwright/test';
import fs from 'fs';
import path from 'path';

test('POSAPT all-module CRUD contract discovery', async ({ page }) => {
  const output: any = {
    capturedAt: new Date().toISOString(),
    pages: [],
    requests: []
  };

  page.on('request', request => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method())) {
      output.requests.push({
        method: request.method(),
        url: request.url(),
        body: request.postData()
      });
    }
  });

  const routes = [
    ['Brands', '/brands'],
    ['Categories', '/categories'],
    ['Customers', '/customers'],
    ['Suppliers', '/suppliers'],
    ['Promotions', '/promotions'],
    ['Roles', '/roles']
  ];

  for (const [name, route] of routes) {
    const result: any = { name, route };

    try {
      await page.goto('https://uatretailadmin.posapt.au' + route, {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });

      await page.waitForTimeout(1500);

      result.url = page.url();
      result.title = await page.title();
      result.forms = await page.locator('form').evaluateAll(forms =>
        forms.map(form => ({
          action: form.getAttribute('action'),
          method: form.getAttribute('method'),
          fields: Array.from(form.querySelectorAll('input,select,textarea,button'))
            .map((el: any) => ({
              tag: el.tagName,
              type: el.type || '',
              name: el.name || '',
              label: el.getAttribute('aria-label') || '',
              placeholder: el.placeholder || '',
              text: el.innerText || ''
            }))
        }))
      );
      result.buttons = await page.getByRole('button').allTextContents();
      result.headings = await page.locator('h1,h2,h3').allTextContents();
    } catch (error: any) {
      result.error = error.message;
    }

    output.pages.push(result);
  }

  fs.mkdirSync('test-results', { recursive: true });
  fs.writeFileSync(
    path.join('test-results', 'crud-contract-discovery.json'),
    JSON.stringify(output, null, 2)
  );

  console.log(JSON.stringify(output, null, 2));
});
