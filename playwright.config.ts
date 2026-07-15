import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['html', { open: 'never' }], ['list']] : 'list',
  use: { baseURL: 'http://127.0.0.1:3100', trace: 'on-first-retry', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    { name:'advertiser', command:'pnpm --filter @ridesads/advertiser-web exec next start -p 3100', url:'http://127.0.0.1:3100/login', reuseExistingServer:!process.env.CI, timeout:120_000 },
    { name:'admin', command:'pnpm --filter @ridesads/admin-web exec next start -p 3101', url:'http://127.0.0.1:3101/login', reuseExistingServer:!process.env.CI, timeout:120_000 },
  ],
});
