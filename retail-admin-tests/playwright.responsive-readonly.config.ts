import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config';

const common = {
  browserName: 'chromium' as const,
  channel: 'chrome',
  baseURL: process.env.BASE_URL || 'https://uatretailadmin.posapt.au',
  storageState: '.auth/user.json',
  ignoreHTTPSErrors: true,
  serviceWorkers: 'block' as const,
  actionTimeout: 15000,
  navigationTimeout: 30000,
  screenshot: 'only-on-failure' as const,
  trace: 'retain-on-failure' as const,
  video: 'retain-on-failure' as const
};

export default defineConfig({
  testDir: './tests',
  testMatch: '**/readonly-responsive-audit.spec.ts',

  timeout: 60000,
  globalTimeout: 30 * 60 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: true,

  reporter: [
    ['list'],
    ['html', {
      outputFolder: 'playwright-report-responsive-readonly',
      open: 'never'
    }]
  ],

  outputDir: 'test-results/responsive-readonly-run',

  projects: [
    {
      name: 'responsive-desktop',
      use: {
        ...common,
        ...devices['Desktop Chrome'],
        browserName: 'chromium',
        channel: 'chrome',
        viewport: { width: 1920, height: 1080 }
      }
    },
    {
      name: 'responsive-laptop',
      use: {
        ...common,
        ...devices['Desktop Chrome'],
        browserName: 'chromium',
        channel: 'chrome',
        viewport: { width: 1366, height: 768 }
      }
    },
    {
      name: 'responsive-tablet',
      use: {
        ...common,
        ...devices['iPad (gen 7)'],
        browserName: 'chromium',
        channel: 'chrome',
        viewport: { width: 810, height: 1080 },
        isMobile: true,
        hasTouch: true
      }
    },
    {
      name: 'responsive-mobile',
      use: {
        ...common,
        ...devices['Pixel 7'],
        browserName: 'chromium',
        channel: 'chrome'
      }
    }
  ]
});
