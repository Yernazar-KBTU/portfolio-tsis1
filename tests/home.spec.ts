import { test, expect } from '@playwright/test';
import { HOME, SECTION_IDS } from './helpers';

test.describe('T01 home page basics', () => {
  test('loads with title, description, lang, charset, one h1 and landmarks @mobile', async ({ page }) => {
    const res = await page.goto(HOME);
    expect(res?.status()).toBe(200);
    await expect(page).toHaveTitle(/Yernazar Altynbekov/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    expect(await page.locator('meta[charset]').getAttribute('charset')).toMatch(/utf-8/i);
    expect((await page.locator('meta[name="description"]').getAttribute('content'))?.length).toBeGreaterThan(50);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main#main')).toHaveCount(1);
    await expect(page.locator('header nav')).toHaveCount(1);
    await expect(page.locator('footer')).toHaveCount(1);
    for (const id of SECTION_IDS) await expect(page.locator(`section#${id}`)).toHaveCount(1);
  });

  test('skip link is the first focusable element and moves focus to main', async ({ page }) => {
    await page.goto(HOME);
    await page.keyboard.press('Tab');
    const skip = page.locator('.skip-link');
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
  });

  for (const [code, letters] of [
    ['en', /[A-Za-z]/],
    ['ru', /[а-яё]/i],
    ['kk', /[әғқңөұүһі]/i]
  ] as const) {
    test(`${code}: UTF-8 text in its own script, absolute canonical and hreflang alternates`, async ({ page }) => {
      const res = await page.goto(`/${code}/`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', code);
      expect(await page.locator('main').innerText()).toMatch(letters);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(canonical).toBe(`https://yernazar.freedev.app/${code}/`);
      const alternates = page.locator('link[rel="alternate"][hreflang]');
      await expect(alternates).toHaveCount(3);
      for (const href of await alternates.evaluateAll((els) => els.map((e) => e.getAttribute('href')))) {
        expect(href).toMatch(/^https:\/\/yernazar\.freedev\.app\/(en|ru|kk)\/$/);
      }
    });
  }

  test('no console errors on load', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(HOME, { waitUntil: 'networkidle' });
    expect(errors).toEqual([]);
  });
});
