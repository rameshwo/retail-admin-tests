import { test, expect } from '@playwright/test';

test('Mock API - return fruit data without calling a real API', async ({ page }) => {
  await page.route('https://qa.test/**', async route => {
    const url = new URL(route.request().url());

    if (url.pathname === '/api/v1/fruits') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        json: [
          { id: 21, name: 'Strawberry' },
          { id: 22, name: 'Mango' },
        ],
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: `
        <!DOCTYPE html>
        <html>
          <body>
            <ul id="fruits"></ul>
            <script>
              fetch('/api/v1/fruits')
                .then(response => response.json())
                .then(fruits => {
                  document.querySelector('#fruits').innerHTML =
                    fruits.map(fruit => '<li>' + fruit.name + '</li>').join('');
                });
            </script>
          </body>
        </html>
      `,
    });
  });

  await page.goto('https://qa.test/');

  await expect(page.getByText('Strawberry')).toBeVisible();
  await expect(page.getByText('Mango')).toBeVisible();
});

test('Mock API - modify a response with controlled test data', async ({ page }) => {
  await page.route('https://qa.test/**', async route => {
    const url = new URL(route.request().url());

    if (url.pathname === '/api/v1/fruits') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        json: [
          { id: 1, name: 'Apple' },
          { id: 2, name: 'Orange' },
          { id: 100, name: 'Loquat' },
        ],
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: `
        <!DOCTYPE html>
        <html>
          <body>
            <ul id="fruits"></ul>
            <script>
              fetch('/api/v1/fruits')
                .then(response => response.json())
                .then(fruits => {
                  document.querySelector('#fruits').innerHTML =
                    fruits.map(fruit => '<li>' + fruit.name + '</li>').join('');
                });
            </script>
          </body>
        </html>
      `,
    });
  });

  await page.goto('https://qa.test/');

  await expect(page.getByText('Apple')).toBeVisible();
  await expect(page.getByText('Orange')).toBeVisible();
  await expect(page.getByText('Loquat')).toBeVisible();
});

test('Mock WebSocket - respond to a client message', async ({ page }) => {
  // Mock the page navigation so DNS is not required
  await page.route('https://qa.test/', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<!DOCTYPE html><html><body><h1>WebSocket test</h1></body></html>',
    });
  });

  // Intercept the WebSocket connection
  await page.routeWebSocket('wss://qa.test/ws', ws => {
    ws.onMessage(message => {
      if (message === 'request') {
        ws.send('response');
      }
    });
  });

  await page.goto('https://qa.test/');

  // Connect and send a message
  const response = page.evaluate(() => {
    return new Promise<string>((resolve, reject) => {
      const socket = new WebSocket('wss://qa.test/ws');

      socket.addEventListener('open', () => {
        socket.send('request');
      });

      socket.addEventListener('message', event => {
        resolve(String(event.data));
        socket.close();
      });

      socket.addEventListener('error', () => {
        reject(new Error('WebSocket connection failed'));
      });
    });
  });

  await expect.poll(() => response).toBe('response');
});
