// Global setup for runs against the deployed site (BASE_URL set).
// InfinityFree answers the first request of a new client with a JavaScript cookie check (aes.js sets a
// `__test` cookie and reloads with `?i=1`). A real browser passes it, but every fresh test context would
// see that interstitial first, and contexts with JavaScript disabled would only get its <noscript> text.
// This setup passes the check once and saves the host's cookie, so each test starts like a returning
// visitor. It does not change the site or what the tests assert.
import { chromium, devices, type FullConfig } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

export const LIVE_STATE = path.resolve('.auth/live-state.json');

export default async function globalSetup(config: FullConfig) {
  const base = config.projects[0]?.use.baseURL;
  if (!base || base.includes('localhost')) return;
  const browser = await chromium.launch();
  // Same browser profile as the `chromium` project: the host cookie is only accepted with the same user agent.
  const context = await browser.newContext({ ...devices['Desktop Chrome'] });
  const page = await context.newPage();
  await page.goto(new URL('/en/', base).toString(), { waitUntil: 'load' });
  await page.waitForLoadState('networkidle');
  const cookies = await context.cookies();
  if (!cookies.some((c) => c.name === '__test')) console.warn('live-setup: host cookie check not seen (no __test cookie)');
  fs.mkdirSync(path.dirname(LIVE_STATE), { recursive: true });
  await context.storageState({ path: LIVE_STATE });
  await browser.close();
}
