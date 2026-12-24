
import { test, expect, Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const modules = [
  ['Overview', '/'],
  ['Sales', '/sales'],
  ['Products', '/products'],
  ['Inventory', '/inventory'],
  ['Labels', '/labels'],
  ['Price Changes', '/price-changes'],
  ['Suppliers', '/suppliers'],
  ['Customers', '/customers'],
  ['Loyalty', '/loyalty'],
  ['Promotions', '/promotions'],
  ['Reports', '/reports'],
  ['Head Office', '/head-office'],
  ['Integrations', '/integrations'],
  ['Payroll', '/payroll'],
  ['Migration', '/migration'],
  ['Staff', '/staffs'],
  ['Settings', '/settings']
] as const;

function safeName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

test.describe('POSAPT read-only module coverage', () => {
  for (const [moduleName, route] of modules) {
    test(`${moduleName}: visible UI inventory`, async ({ page }, testInfo) => {
      const errors: string[] = [];
      const blockedWrites: string[] = [];

      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => {
        if (message.type() === 'error') errors.push(message.text());
      });

      // Block non-read HTTP methods before navigating.
      await page.route('**/*', async routeRequest => {
        const request = routeRequest.request();
        const method = request.method().toUpperCase();

        if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
          blockedWrites.push(`${method} ${request.url()}`);
          await routeRequest.abort('blockedbyclient');
          return;
        }

        await routeRequest.continue();
      });

      const response = await page.goto(route, {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });

      await page.waitForTimeout(1000);

      const currentUrl = page.url();

      if (/\/login(?:[/?#]|$)/i.test(currentUrl)) {
        test.skip(true, 'Authentication unavailable; no login attempted.');
      }

      const inventory = await page.evaluate(() => {
        const visible = (element: Element) => {
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            rect.width > 0 &&
            rect.height > 0;
        };

        const controls = Array.from(document.querySelectorAll(
          'button, input, select, textarea, [role="button"], [role="tab"], [role="checkbox"], [role="switch"]'
        )).filter(visible).map(element => ({
          tag: element.tagName,
          role: element.getAttribute('role'),
          text: (element.textContent || '').trim().slice(0, 150),
          type: element.getAttribute('type'),
          label: element.getAttribute('aria-label'),
          disabled: (element as HTMLInputElement).disabled || false
        }));

        const fields = Array.from(document.querySelectorAll(
          'input, select, textarea'
        )).filter(visible).map(element => ({
          tag: element.tagName,
          type: element.getAttribute('type'),
          name: element.getAttribute('name'),
          placeholder: element.getAttribute('placeholder'),
          required: (element as HTMLInputElement).required,
          disabled: (element as HTMLInputElement).disabled
        }));

        return {
          title: document.title,
          headings: Array.from(document.querySelectorAll('h1,h2,h3'))
            .filter(visible)
            .map(element => (element.textContent || '').trim()),
          links: Array.from(document.querySelectorAll('a'))
            .filter(visible)
            .map(element => ({
              text: (element.textContent || '').trim(),
              href: element.getAttribute('href')
            })),
          controls,
          fields,
          dialogs: document.querySelectorAll('[role="dialog"]').length,
          images: Array.from(document.images).filter(visible).map(image => ({
            src: image.currentSrc || image.src,
            loaded: image.complete && image.naturalWidth > 0
          })),
          viewportWidth: document.documentElement.clientWidth,
          documentWidth: document.documentElement.scrollWidth,
          documentHeight: document.documentElement.scrollHeight
        };
      });

      const result = {
        module: moduleName,
        route,
        url: currentUrl,
        httpStatus: response?.status() ?? null,
        viewport: testInfo.project.name,
        inventory,
        pageErrors: errors,
        blockedWrites
      };

      const outputDirectory = path.join(
        process.cwd(),
        'test-results',
        'complete-readonly-run',
        'evidence'
      );

      fs.mkdirSync(outputDirectory, { recursive: true });

      const filename = `${safeName(moduleName)}-${testInfo.project.name}`;

      fs.writeFileSync(
        path.join(outputDirectory, `${filename}.json`),
        JSON.stringify(result, null, 2),
        'utf8'
      );

      await page.screenshot({
        path: path.join(outputDirectory, `${filename}.png`),
        fullPage: false,
        animations: 'disabled'
      });

      expect(
        inventory.documentWidth,
        `${moduleName} has horizontal overflow`
      ).toBeLessThanOrEqual(inventory.viewportWidth + 1);

      expect(errors, `${moduleName} has browser errors`).toEqual([]);
    });
  }
});
