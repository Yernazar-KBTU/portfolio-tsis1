import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const htaccess = () => fs.readFileSync('dist/.htaccess', 'utf8');

test.describe('T17 server config and CSP', () => {
  test('.htaccess forces HTTPS, sets 404 page, caching and security headers', () => {
    const h = htaccess();
    expect(h).toMatch(/RewriteCond %\{HTTPS\} off/);
    expect(h).toMatch(/RewriteRule .*https:\/\/%\{HTTP_HOST\}/);
    expect(h).toContain('ErrorDocument 404 /404.html');
    expect(h).toContain('X-Content-Type-Options "nosniff"');
    expect(h).toContain('Referrer-Policy');
    expect(h).toContain("frame-ancestors 'none'");
    expect(h).toMatch(/script-src 'self' 'sha256-[A-Za-z0-9+/=]+'/);
    expect(h).not.toContain('__CSP');
    expect(h).toContain('Options -Indexes');
  });

  test('pages run under the production CSP without violations', async ({ page }) => {
    const csp = htaccess().match(/Content-Security-Policy "([^"]+)"/)![1].replace(' upgrade-insecure-requests', '');
    await page.route('**/*', async (route) => {
      const res = await route.fetch();
      const headers = { ...res.headers() };
      if ((headers['content-type'] ?? '').includes('text/html')) headers['content-security-policy'] = csp;
      await route.fulfill({ response: res, headers });
    });
    const violations: string[] = [];
    await page.exposeFunction('reportViolation', (v: string) => violations.push(v));
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (e) =>
        (window as unknown as { reportViolation: (s: string) => void }).reportViolation(`${e.violatedDirective} ${e.blockedURI}`)
      );
    });
    for (const p of ['/en/', '/en/privacy/']) {
      await page.goto(p, { waitUntil: 'networkidle' });
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(300);
    }
    expect(violations).toEqual([]);
    // the motion script really ran under the CSP
    expect(await page.evaluate(() => (window as unknown as { __motion?: boolean }).__motion)).toBe(true);
  });
});
