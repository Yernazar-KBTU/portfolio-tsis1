import { defineConfig, devices } from '@playwright/test';

// BASE_URL lets the same suite run against the deployed site:
//   BASE_URL=https://<subdomain>.freedev.app npm run test:live
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4321';
const isLocal = !process.env.BASE_URL;

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  timeout: 45_000,
  fullyParallel: true,
  reporter: [['list'], ['json', { outputFile: 'tests/results/results.json' }], ['html', { outputFolder: 'tests/results/html', open: 'never' }]],
  use: { baseURL: BASE_URL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }, grep: /@mobile/ }
  ],
  webServer: isLocal
    ? { command: 'npm run preview', url: 'http://localhost:4321/en/', reuseExistingServer: true, timeout: 60_000 }
    : undefined
});
