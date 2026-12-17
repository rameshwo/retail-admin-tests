import { test, expect, type Page } from '@playwright/test';

const MOCK_URL = 'https://browser-mock.test/';

async function serveMockPage(page: Page) {
  await page.route(MOCK_URL, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: `
        <!DOCTYPE html>
        <html>
          <body>
            <div class="battery-percentage"></div>
            <div class="battery-status"></div>
            <div class="battery-fully"></div>

            <script>
              async function showBattery() {
                const battery = await navigator.getBattery();

                function update() {
                  document.querySelector('.battery-percentage').textContent =
                    (battery.level * 100) + '%';

                  document.querySelector('.battery-status').textContent =
                    battery.charging ? 'Adapter' : 'Battery';

                  document.querySelector('.battery-fully').textContent =
                    battery.chargingTime === Infinity
                      ? 'Unknown'
                      : '00:' + String(battery.chargingTime / 60).padStart(2, '0');
                }

                battery.addEventListener('chargingchange', update);
                battery.addEventListener('levelchange', update);
                update();
              }

              showBattery();
            </script>
          </body>
        </html>
      `,
    });
  });
}

test('Mock browser API - display battery status before page load', async ({ page }) => {
  await page.addInitScript(() => {
    const mockBattery = {
      level: 0.90,
      charging: true,
      chargingTime: 1800,
      dischargingTime: Infinity,
      addEventListener: () => {},
    };

    Object.defineProperty(navigator, 'getBattery', {
      configurable: true,
      value: async () => mockBattery,
    });
  });

  await serveMockPage(page);
  await page.goto(MOCK_URL);

  await expect(page.locator('.battery-percentage')).toHaveText('90%');
  await expect(page.locator('.battery-status')).toHaveText('Adapter');
  await expect(page.locator('.battery-fully')).toHaveText('00:30');
});

test('Mock browser API - override a read-only property', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'cookieEnabled', {
      configurable: true,
      value: false,
    });
  });

  await page.goto('about:blank');

  const cookieEnabled = await page.evaluate(() => navigator.cookieEnabled);

  expect(cookieEnabled).toBe(false);
});

test('Mock browser API - record expected API calls', async ({ page }) => {
  const calls: string[] = [];

  await page.exposeFunction('logCall', (message: string) => {
    calls.push(message);
  });

  await page.addInitScript(() => {
    const mockBattery = {
      level: 0.75,
      charging: true,
      chargingTime: 1800,
      dischargingTime: Infinity,

      addEventListener: (name: string) => {
        void (window as any).logCall('addEventListener:' + name);
      },
    };

    Object.defineProperty(navigator, 'getBattery', {
      configurable: true,
      value: async () => {
        await (window as any).logCall('getBattery');
        return mockBattery;
      },
    });
  });

  await serveMockPage(page);
  await page.goto(MOCK_URL);

  await expect(page.locator('.battery-percentage')).toHaveText('75%');

  expect(calls).toEqual([
    'getBattery',
    'addEventListener:chargingchange',
    'addEventListener:levelchange',
  ]);
});

test('Mock browser API - update battery level and charging status', async ({ page }) => {
  await page.addInitScript(() => {
    class BatteryMock {
      level = 0.10;
      charging = false;
      chargingTime = Infinity;
      dischargingTime = Infinity;

      private chargingListeners: Array<() => void> = [];
      private levelListeners: Array<() => void> = [];

      addEventListener(name: string, callback: () => void) {
        if (name === 'chargingchange') {
          this.chargingListeners.push(callback);
        }

        if (name === 'levelchange') {
          this.levelListeners.push(callback);
        }
      }

      setLevel(value: number) {
        this.level = value;
        this.levelListeners.forEach(callback => callback());
      }

      setCharging(value: boolean) {
        this.charging = value;
        this.chargingTime = value ? 1800 : Infinity;
        this.chargingListeners.forEach(callback => callback());
      }
    }

    const mockBattery = new BatteryMock();

    Object.defineProperty(navigator, 'getBattery', {
      configurable: true,
      value: async () => mockBattery,
    });

    Object.defineProperty(window, 'mockBattery', {
      configurable: true,
      value: mockBattery,
    });
  });

  await serveMockPage(page);
  await page.goto(MOCK_URL);

  await expect(page.locator('.battery-percentage')).toHaveText('10%');
  await expect(page.locator('.battery-status')).toHaveText('Battery');

  await page.evaluate(() => {
    (window as any).mockBattery.setLevel(0.275);
  });

  await expect(page.locator('.battery-percentage')).toHaveText('27.500000000000004%');

  await page.evaluate(() => {
    (window as any).mockBattery.setCharging(true);
  });

  await expect(page.locator('.battery-status')).toHaveText('Adapter');
  await expect(page.locator('.battery-fully')).toHaveText('00:30');
});
