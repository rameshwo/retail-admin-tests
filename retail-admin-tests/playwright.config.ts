
import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config';

const storageState = '.auth/user.json';

const ui = {
  dependencies: ['setup'],
  testIgnore: /(?:api|modules|api-auth)\//,
};

export default defineConfig({
  testDir: './tests',

  timeout: 60_000,
  globalTimeout: 60 * 60 * 1000,

  expect: {
    timeout: 10_000,
  },

  retries: process.env.CI ? 2 : 1,
  workers: 1,
  fullyParallel: false,

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],

  outputDir: 'test-results',

  use: {
    baseURL: process.env.BASE_URL || 'https://uatretailadmin.posapt.au',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    ignoreHTTPSErrors: true,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },

  projects: [
    // Authentication setup
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts/,
    },

    // API tests
    {
      name: 'api',
      testMatch: /(?:api|modules)\/.*\.spec\.ts/,
      use: {
        baseURL: process.env.API_URL || 'https://uatretailadmin.posapt.au',
      },
    },

    // Authenticated API tests
    {
      name: 'api-auth',
      testMatch: /api-auth\/.*\.spec\.ts/,
      dependencies: ['setup'],
      use: {
        baseURL: process.env.API_URL || 'https://uatretailadmin.posapt.au',
      },
    },

    // Page tests
    {
      name: 'pages',
      testMatch: /pages\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
      },
    },

    // Desktop Google Chrome
    {
      name: 'desktop-chrome',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        storageState,
      },
      ...ui,
    },

    // Laptop
    {
      name: 'laptop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1366, height: 768 },
        storageState,
      },
      ...ui,
    },

    // Tablet
    {
      name: 'tablet',
      use: {
        ...devices['iPad (gen 7)'],
        storageState,
      },
      ...ui,
    },

    // Mobile
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        storageState,
      },
      ...ui,
    },

    // WebKit
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        storageState,
      },
      ...ui,
    },
  ],
});
