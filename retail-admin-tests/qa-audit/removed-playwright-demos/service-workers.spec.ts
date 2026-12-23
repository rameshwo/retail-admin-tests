import { test, expect } from '@playwright/test';

test.describe('Service Workers', () => {
  test.skip(
    ({ browserName }) => browserName !== 'chromium',
    'Service Workers are supported only in Chromium-based browsers.'
  );

  test('registers and activates a service worker', async ({ browser }) => {
    const context = await browser.newContext({
      serviceWorkers: 'allow',
    });

    try {
      await context.route('https://sw.test/**', async route => {
        const url = route.request().url();

        if (url.endsWith('/')) {
          await route.fulfill({
            status: 200,
            contentType: 'text/html',
            body: `
              <!DOCTYPE html>
              <html>
                <body>
                  <h1>Service Worker Test</h1>
                  <script>
                    navigator.serviceWorker.register('/sw.js');
                  </script>
                </body>
              </html>
            `,
          });
          return;
        }

        if (url.endsWith('/sw.js')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/javascript',
            body: `
              self.addEventListener('install', event => {
                self.skipWaiting();
              });

              self.addEventListener('activate', event => {
                event.waitUntil(self.clients.claim());
              });

              self.addEventListener('fetch', event => {
                if (new URL(event.request.url).pathname === '/offline-data') {
                  event.respondWith(
                    new Response('served-by-service-worker', {
                      headers: { 'Content-Type': 'text/plain' }
                    })
                  );
                }
              });
            `,
          });
          return;
        }

        await route.continue();
      });

      const page = await context.newPage();

      await page.goto('https://sw.test/');

      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;

        if (!navigator.serviceWorker.controller) {
          await new Promise<void>(resolve => {
            navigator.serviceWorker.addEventListener(
              'controllerchange',
              () => resolve(),
              { once: true }
            );
          });
        }
      });

      const workers = context.serviceWorkers();

      expect(workers.length).toBeGreaterThan(0);

      const result = await page.evaluate(async () => {
        const response = await fetch('/offline-data');
        return response.text();
      });

      expect(result).toBe('served-by-service-worker');
    } finally {
      await context.close();
    }
  });

  test('identifies Service Worker requests safely', async ({ browser }) => {
    const context = await browser.newContext({
      serviceWorkers: 'allow',
    });

    const serviceWorkerRequests: string[] = [];

    context.on('request', request => {
      if (request.serviceWorker()) {
        serviceWorkerRequests.push(request.url());
      }
    });

    try {
      const page = await context.newPage();

      await context.route('https://sw-events.test/**', async route => {
        const url = route.request().url();

        if (url.endsWith('/')) {
          await route.fulfill({
            status: 200,
            contentType: 'text/html',
            body: `
              <script>
                navigator.serviceWorker.register('/sw.js');
              </script>
            `,
          });
        } else if (url.endsWith('/sw.js')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/javascript',
            body: `
              self.addEventListener('fetch', event => {
                event.respondWith(fetch(event.request));
              });

              self.addEventListener('activate', event => {
                event.waitUntil(self.clients.claim());
              });
            `,
          });
        } else {
          await route.fulfill({
            status: 200,
            body: 'mock response',
          });
        }
      });

      await page.goto('https://sw-events.test/');

      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;

        if (!navigator.serviceWorker.controller) {
          await new Promise<void>(resolve => {
            navigator.serviceWorker.addEventListener(
              'controllerchange',
              () => resolve(),
              { once: true }
            );
          });
        }
      });

      await page.evaluate(async () => {
        await fetch('/worker-request');
      });

      expect(
        serviceWorkerRequests.some(url => url.includes('/worker-request'))
      ).toBeTruthy();
    } finally {
      await context.close();
    }
  });
});
