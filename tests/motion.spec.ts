import { test, expect } from '@playwright/test';
import { HOME, SECTION_IDS } from './helpers';

const visibleState = (page: import('@playwright/test').Page) =>
  page.evaluate((ids) =>
    ['aside.profile', '.dock', ...ids.map((id) => `section#${id}`)].map((sel) => {
      const el = document.querySelector(sel)!;
      const cs = getComputedStyle(el);
      return { sel, opacity: cs.opacity, visibility: cs.visibility, transform: cs.transform };
    }), SECTION_IDS);

test.describe('T11 / T13 motion safety', () => {
  test('reduced motion: everything visible immediately, nothing moved @mobile', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(HOME);
    await expect(page.locator('html')).not.toHaveClass(/motion/);
    await page.waitForTimeout(300);
    for (const s of await visibleState(page)) {
      expect(s.opacity, s.sel).toBe('1');
      expect(s.visibility, s.sel).toBe('visible');
      expect(s.transform, s.sel).toBe('none');
    }
    // count-up does not run: final numbers are in place
    await expect(page.locator('.stat__value').first()).toHaveText('24');
  });

  test('JavaScript disabled: all content readable', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(HOME);
    for (const s of await visibleState(page)) {
      expect(s.opacity, s.sel).toBe('1');
      expect(s.visibility, s.sel).toBe('visible');
    }
    await expect(page.locator('#contact')).toContainText('GitHub');
    await ctx.close();
  });

  test('with motion: sections are revealed after scrolling to them', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(HOME, { waitUntil: 'networkidle' });
    for (const id of SECTION_IDS) {
      await page.locator(`section#${id}`).scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, 300));
      await expect(page.locator(`section#${id}`)).toHaveCSS('opacity', '1', { timeout: 3000 });
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('.stat__value').first()).toHaveText('24', { timeout: 3000 });
  });
});
