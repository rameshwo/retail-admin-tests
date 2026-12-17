import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config';

const storageState = '.auth/user.json';
const ui = { dependencies: ['setup'], testIgnore: /(?:api|modules)\// };

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: 1,
  workers: 2,
  reporter: [['html', { open: 'never' }], ['list'], ['junit', { outputFile: 'test-results/junit.xml' }]],
  use: {
    baseURL: process.env.BASE_URL || 'https://uatretailadmin.posapt.au',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    ignoreHTTPSErrors: true,
  },
  reporter: [
  ['list'],
  ['html', {
    outputFolder: 'playwright-report',
    open: 'never'
  }]
],
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'api',
      testMatch: /(?:api|modules)\/.*\.spec\.ts/,
      use: { baseURL: process.env.API_URL || 'https://uatrposapi.posapt.au' },
    },
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'], storageState }, ...ui },
    { name: 'laptop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 }, storageState }, ...ui },
    { name: 'tablet', use: { ...devices['iPad (gen 7)'], storageState }, ...ui },
    { name: 'mobile', use: { ...devices['Pixel 7'], storageState }, ...ui },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], storageState }, ...ui },
  ],
});
