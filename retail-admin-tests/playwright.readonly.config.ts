import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/readonly-module-audit.spec.ts',

  timeout: 60000,
  globalTimeout: 20 * 60 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: true,

  reporter: [
    ['list'],
    ['html', {
      outputFolder: 'playwright-report-readonly',
      open: 'never'
    }]
  ],

  outputDir: 'test-results/readonly-run',

  use: {
    ...devices['Desktop Chrome'],
    channel: 'chrome',
    baseURL: process.env.BASE_URL || 'https://uatretailadmin.posapt.au',
    storageState: '.auth/user.json',
    ignoreHTTPSErrors: true,
    serviceWorkers: 'block',
    actionTimeout: 15000,
    navigationTimeout: 30000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure'
  },

  projects: [
    {
      name: 'readonly-chrome'
    }
  ]
});
