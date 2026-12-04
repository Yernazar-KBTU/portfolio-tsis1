import { test, expect } from '@playwright/test';
import { SECTION_IDS } from './helpers';

// T23 browser compatibility: the same checks in Chromium, Firefox (Gecko) and WebKit (Safari engine).
// The firefox and webkit projects in playwright.config.ts run only the @compat tests.
test.describe('T23 browser compatibility @compat', () => {
  for (const code of ['en', 'ru', 'kk']) {
    test(`${code} home renders every section, one h1, fonts and no script errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const res = await page.goto(`/${code}/`, { waitUntil: 'load' });
      expect(res?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', code);
      await expect(page.locator('h1')).toHaveCount(1);
      for (const id of SECTION_IDS) await expect(page.locator(`section#${id}`)).toHaveCount(1);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.fonts.check('16px Poppins'))).toBe(true);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  }

  test('language switch keeps the page: EN privacy -> KZ privacy -> RU privacy', async ({ page }) => {
    await page.goto('/en/privacy/');
    await page.locator('.lang a[hreflang="kk"]').first().click();
    await expect(page).toHaveURL(/\/kk\/privacy\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'kk');
    await page.locator('.lang a[hreflang="ru"]').first().click();
    await expect(page).toHaveURL(/\/ru\/privacy\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  });

  test('dock link brings its section into view', async ({ page }) => {
    await page.goto('/en/');
    await page.locator('header nav a[href$="#contact"]').first().click();
    await expect(page.locator('section#contact')).toBeInViewport({ timeout: 5000 });
  });
});
