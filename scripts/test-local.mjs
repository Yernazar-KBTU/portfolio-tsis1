// Run the Playwright suite against already running preview servers.
// Use it when `astro dev` occupies :4321 (Playwright would reuse the dev server and the CSP test fails).
//   npx astro preview --port 4322 --ignore-lock
//   npm run build:formtest && npx astro preview --outDir dist-formtest --port 4323 --ignore-lock
//   node scripts/test-local.mjs [extra playwright args]
// With LIVE=1 it runs the chromium project against https://yernazar.freedev.app (same as npm run test:live).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const live = process.env.LIVE === '1';
const env = {
  ...process.env,
  BASE_URL: process.env.BASE_URL ?? (live ? 'https://yernazar.freedev.app' : 'http://localhost:4322'),
  FORM_BASE_URL: process.env.FORM_BASE_URL ?? (live ? '' : 'http://localhost:4323')
};
const args = ['playwright', 'test', ...(live ? ['--project=chromium'] : []), ...process.argv.slice(2)];
const r = spawnSync('npx', args, { cwd: root, env, stdio: 'inherit' });
process.exit(r.status ?? 1);
