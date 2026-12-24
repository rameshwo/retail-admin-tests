import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/action-audit.spec.ts',
  timeout: 90000,
  globalTimeout: 60 * 60 * 1000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: true,
  reporter: [
    ['list'],
    ['html', {
      outputFolder: 'playwright-report-action-audit',
      open: 'never'
    }]
  ],
  outputDir: 'test-results/action-audit-run',
  use: {
    ...devices['Desktop Chrome'],
    browserName: 'chromium',
    channel: 'chrome',
    baseURL: process.env.BASE_URL ||
      'https://uatretailadmin.posapt.au',
    storageState: '.auth/user.json',
    ignoreHTTPSErrors: true,
    serviceWorkers: 'block',
    actionTimeout: 15000,
    navigationTimeout: 30000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    viewport: { width: 1440, height: 900 }
  },
  projects: [
    { name: 'action-audit-chrome' }
  ]
});
