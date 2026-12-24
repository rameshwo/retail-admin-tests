
import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

const authFile = '.auth/user.json';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/complete-readonly-coverage.spec.ts',
  outputDir: 'test-results/complete-readonly-run',
  timeout: 60000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [
    ['list'],
    ['html', {
      outputFolder: 'playwright-report/complete-readonly',
      open: 'never'
    }]
  ],
  use: {
    baseURL: 'https://uatretailadmin.posapt.au',
    browserName: 'chromium',
    channel: 'chrome',
    ignoreHTTPSErrors: true,
    serviceWorkers: 'block',
    ...(existsSync(authFile) ? { storageState: authFile } : {}),
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [
    {
      name: 'desktop',
      use: { viewport: { width: 1920, height: 1080 } }
    },
    {
      name: 'laptop',
      use: { viewport: { width: 1366, height: 768 } }
    },
    {
      name: 'tablet',
      use: {
        viewport: { width: 810, height: 1080 },
        isMobile: true,
        hasTouch: true
      }
    },
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        browserName: 'chromium',
        channel: 'chrome'
      }
    }
  ]
});
