import { defineConfig, devices } from '@playwright/test';

// BASE_URL lets the same suite run against the deployed site:
//   BASE_URL=https://<subdomain>.freedev.app npm run test:live
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4321';
const isLocal = !process.env.BASE_URL;
const isRemote = !/\/\/(localhost|127\.0\.0\.1)[:/]/.test(BASE_URL);
const RESULTS = isRemote ? 'tests/results/live' : 'tests/results';
// Second local build with a fake Web3Forms key, only for the contact-form tests (tests/contact.spec.ts).
// The production build has no key, so it renders no form. fetch to Web3Forms is mocked in the tests.
export const FORM_PORT = 4323;

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  timeout: 45_000,
  fullyParallel: true,
  // Runs against the deployed site keep their results apart from the local release run (tests/results/live/).
  reporter: [['list'], ['json', { outputFile: `${RESULTS}/results.json` }], ['html', { outputFolder: `${RESULTS}/html`, open: 'never' }]],
  // Live runs: pass the host's one-time cookie check first and reuse its cookie (tests/live-setup.ts).
  ...(isRemote ? { globalSetup: './tests/live-setup.ts' } : {}),
  use: { baseURL: BASE_URL, trace: 'retain-on-failure', ...(isRemote ? { storageState: '.auth/live-state.json' } : {}) },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }, grep: /@mobile/ },
    // T23 browser compatibility (tests/compat.spec.ts). Needs `npx playwright install webkit`.
    // Firefox is opt-in (COMPAT_FIREFOX=1): its headless build could not create a profile in the sandbox of
    // the 2026-12-05 run.
    ...(process.env.COMPAT_FIREFOX
      ? [{ name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } }, grep: /@compat/ }]
      : []),
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } }, grep: /@compat/ },
    { name: 'iphone', use: { ...devices['iPhone 13'] }, grep: /@compat/ }
  ],
  webServer: isLocal
    ? [
        { command: 'npm run preview', url: 'http://localhost:4321/en/', reuseExistingServer: true, timeout: 60_000 },
        {
          command: `npm run build:formtest && npx astro preview --outDir dist-formtest --port ${FORM_PORT} --ignore-lock`,
          url: `http://localhost:${FORM_PORT}/en/`,
          reuseExistingServer: false,
          timeout: 120_000
        }
      ]
    : undefined
});
