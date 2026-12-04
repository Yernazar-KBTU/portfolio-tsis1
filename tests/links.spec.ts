import { test, expect } from '@playwright/test';

const PAGES = ['/en/', '/en/privacy/', '/404.html'];

test('T04 every internal link resolves and every new-tab link is safe', async ({ page, request }) => {
  const internal = new Set<string>();
  const external = new Set<string>();
  for (const p of PAGES) {
    await page.goto(p);
    const anchors = await page.$$eval('a[href]', (as) =>
      as.map((a) => ({ href: a.getAttribute('href')!, target: a.getAttribute('target'), rel: a.getAttribute('rel') ?? '' }))
    );
    for (const a of anchors) {
      expect(a.href.trim(), `empty href on ${p}`).not.toBe('');
      expect(a.href).not.toBe('#');
      if (a.target === '_blank') expect(a.rel).toContain('noopener');
      if (a.href.startsWith('mailto:')) continue; // e-mail links are checked in contact.spec.ts
      if (/^https?:/.test(a.href)) external.add(a.href);
      else if (a.href.startsWith('#')) {
        const id = a.href.slice(1);
        expect(await page.locator(`[id="${id}"]`).count(), `missing #${id} on ${p}`).toBe(1);
      } else internal.add(new URL(a.href, `http://x${p}`).pathname);
    }
  }
  for (const path of internal) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
  }
  // external links: only https, only the expected hosts
  for (const href of external) {
    expect(href.startsWith('https://')).toBe(true);
    expect(new URL(href).hostname).toMatch(/(^|\.)github\.com$|(^|\.)linkedin\.com$|(^|\.)instagram\.com$|(^|\.)web3forms\.com$/);
  }
});
