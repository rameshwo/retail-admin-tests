import { test, expect, type Page } from '@playwright/test';

const BASE_URL = 'https://network.test';

async function mockHomePage(page: Page, body: string) {
  await page.route(`${BASE_URL}/`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body,
    });
  });
}

test('Network - monitor HTTP requests and responses', async ({ page }) => {
  const requests: string[] = [];
  const responses: number[] = [];

  await page.route(`${BASE_URL}/`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: `
        <html><body>
          <div id="result"></div>
          <script>
            fetch('/api/data')
              .then(response => response.json())
              .then(data => {
                document.querySelector('#result').textContent = data.message;
              });
          </script>
        </body></html>
      `,
    });
  });

  await page.route(`${BASE_URL}/api/data`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      json: { message: 'Network request successful' },
    });
  });

  page.on('request', request => requests.push(request.url()));
  page.on('response', response => responses.push(response.status()));

  await page.goto(`${BASE_URL}/`);

  await expect(page.getByText('Network request successful')).toBeVisible();

  expect(requests.some(url => url.includes('/api/data'))).toBe(true);
  expect(responses).toContain(200);
});

test('Network - wait for a specific API response', async ({ page }) => {
  await mockHomePage(page, `
    <html><body>
      <button id="update">Update</button>
      <div id="result"></div>
      <script>
        document.querySelector('#update').addEventListener('click', async () => {
          const response = await fetch('/api/fetch_data');
          const data = await response.json();
          document.querySelector('#result').textContent = data.message;
        });
      </script>
    </body></html>
  `);

  await page.route(`${BASE_URL}/api/fetch_data`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      json: { message: 'Updated successfully' },
    });
  });

  await page.goto(`${BASE_URL}/`);

  const responsePromise = page.waitForResponse('**/api/fetch_data');

  await page.getByRole('button', { name: 'Update' }).click();

  const response = await responsePromise;

  expect(response.status()).toBe(200);
  await expect(page.getByText('Updated successfully')).toBeVisible();
});

test('Network - fulfill an intercepted API request', async ({ page }) => {
  await mockHomePage(page, `
    <html><body>
      <div id="result"></div>
      <script>
        fetch('/api/products')
          .then(response => response.json())
          .then(data => {
            document.querySelector('#result').textContent = data[0].name;
          });
      </script>
    </body></html>
  `);

  let intercepted = false;

  await page.route(`${BASE_URL}/api/products`, async route => {
    intercepted = true;

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      json: [{ id: 1, name: 'Mock Product' }],
    });
  });

  await page.goto(`${BASE_URL}/`);

  await expect(page.getByText('Mock Product')).toBeVisible();
  expect(intercepted).toBe(true);
});

test('Network - modify request headers through route fallback', async ({ page }) => {
  await mockHomePage(page, `
    <html><body>
      <div id="result"></div>
      <script>
        fetch('/api/headers', {
          headers: { 'x-secret': 'test-secret', 'x-qa': 'playwright' }
        })
          .then(response => response.json())
          .then(data => {
            document.querySelector('#result').textContent =
              data['x-secret'] ? 'Secret present' : 'Secret removed';
          });
      </script>
    </body></html>
  `);

  // Downstream route receives the modified request headers.
  await page.route(`${BASE_URL}/api/headers`, async route => {
    const headers = route.request().headers();

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      json: {
        'x-secret': headers['x-secret'] || null,
        'x-qa': headers['x-qa'] || null,
      },
    });
  });

  // This route removes x-secret before passing to the next handler.
  await page.route(`${BASE_URL}/api/headers`, async route => {
    const headers = { ...route.request().headers() };
    delete headers['x-secret'];

    await route.fallback({ headers });
  });

  await page.goto(`${BASE_URL}/`);

  await expect(page.getByText('Secret removed')).toBeVisible();
});

test('Network - abort image requests', async ({ page }) => {
  await mockHomePage(page, `
    <html><body>
      <h1>Image blocking test</h1>
      <img src="${BASE_URL}/images/test.png" alt="Test image">
    </body></html>
  `);

  let imageAborted = false;

  await page.route('**/*.{png,jpg,jpeg}', async route => {
    imageAborted = true;
    await route.abort();
  });

  await page.goto(`${BASE_URL}/`);

  await expect(page.getByRole('heading', {
    name: 'Image blocking test',
  })).toBeVisible();

  await expect.poll(() => imageAborted).toBe(true);
});

test('Network - modify a mocked API response', async ({ page }) => {
  await mockHomePage(page, `
    <html><body>
      <div id="result"></div>
      <script>
        fetch('/api/title')
          .then(response => response.json())
          .then(data => {
            document.querySelector('#result').textContent = data.title;
          });
      </script>
    </body></html>
  `);

  await page.route(`${BASE_URL}/api/title`, async route => {
    const originalData = { title: 'Products' };

    const modifiedData = {
      ...originalData,
      title: 'QA Products',
    };

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      json: modifiedData,
    });
  });

  await page.goto(`${BASE_URL}/`);

  await expect(page.getByText('QA Products')).toBeVisible();
});

test('Network - inspect WebSocket frames', async ({ page }) => {
  await mockHomePage(page, '<html><body><h1>WebSocket test</h1></body></html>');

  const clientFrames: string[] = [];
  const serverFrames: string[] = [];

  await page.routeWebSocket(`${BASE_URL.replace('https:', 'wss:')}/ws`, ws => {
    ws.onMessage(message => {
      const frame = String(message);
      clientFrames.push(frame);

      if (frame === 'hello') {
        const reply = 'hello from server';
        serverFrames.push(reply);
        ws.send(reply);
      }
    });
  });

  await page.goto(`${BASE_URL}/`);

  const response = page.evaluate(() => {
    return new Promise<string>((resolve, reject) => {
      const socket = new WebSocket('wss://network.test/ws');

      socket.addEventListener('open', () => socket.send('hello'));

      socket.addEventListener('message', event => {
        resolve(String(event.data));
        socket.close();
      });

      socket.addEventListener('error', () => {
        reject(new Error('WebSocket connection failed'));
      });
    });
  });

  await expect.poll(() => response).toBe('hello from server');
  await expect.poll(() => clientFrames).toContain('hello');
  await expect.poll(() => serverFrames).toContain('hello from server');
});

