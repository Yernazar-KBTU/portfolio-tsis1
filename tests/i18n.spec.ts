import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { flattenKeys, HOME } from './helpers';
import { en } from '../src/i18n/en';
import { getDict, locales } from '../src/i18n';

test.describe('T08 i18n', () => {
  test('every locale file has exactly the keys of en.ts', async () => {
    const dir = path.resolve('src/i18n');
    const files = fs.readdirSync(dir).filter((f) => /^[a-z]{2}\.ts$/.test(f));
    expect(files.sort()).toEqual(locales.map((locale) => `${locale}.ts`).sort());
    const base = flattenKeys(en).sort();
    for (const file of files) {
      const mod = await import(path.join(dir, file));
      const dict = mod[file.slice(0, 2)];
      expect(dict, `${file} must export const ${file.slice(0, 2)}`).toBeTruthy();
      const keys = flattenKeys(dict).sort();
      expect(keys.filter((k) => !base.includes(k)), `${file}: extra keys`).toEqual([]);
      expect(base.filter((k) => !keys.includes(k)), `${file}: missing keys`).toEqual([]);
    }
  });

  test('every localized value is a non-empty string', async () => {
    const walk = (v: unknown, p: string): string[] =>
      typeof v === 'string' ? (v.trim() ? [] : [p]) : Object.entries(v as object).flatMap(([k, x]) => walk(x, `${p}.${k}`));
    for (const locale of locales) expect(walk(getDict(locale), locale)).toEqual([]);
  });

  test('language switcher shows only enabled locales, no dead links', async ({ page }) => {
    await page.goto(HOME);
    const items = page.locator('[data-lang-switch] li');
    await expect(items).toHaveCount(locales.length);
    await expect(page.locator('[data-lang-switch] [aria-current="true"]')).toHaveText(/EN/);
    for (const href of await page.locator('[data-lang-switch] a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
      expect(href).toMatch(/^\/[a-z]{2}\//);
    }
  });
});

test('home switcher opens Russian and Kazakh and preserves a shared section fragment @mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const switcher = page.locator('[data-lang-switch]');
  for (const [code, label] of [['ru', 'Русский'], ['kk', 'Қазақша']] as const) {
    await page.goto(HOME);
    await page.locator('[data-dock-target="projects"]').click();
    const link = switcher.getByRole('link', { name: label, exact: true });
    await expect(link).toHaveAttribute('hreflang', code);
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/${code}/#projects$`));
    await expect(page.locator('html')).toHaveAttribute('lang', code);
    await expect(page).toHaveTitle(getDict(code).meta.title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', getDict(code).meta.description);
    await expect(page.locator('h1')).toContainText(getDict(code).hero.titleLine2);
    await expect(page.locator('#projects')).toBeInViewport();
  }
  await expect(switcher.locator('[aria-current="true"]')).toHaveText(/KZ/);
  await expect(page.locator('.profile')).toContainText('Өскемен');
  await expect(page.locator('h1')).toContainText('Ұйқы?');
  await expect(page.locator('#about')).toContainText('Әртүрлі пәннен');
  const kazakhAlphabet = 'ӘәҒғҚқҢңӨөҰұҮүҺһІі';
  const counts = await page.evaluate(async (letters) => {
    await document.fonts.ready;
    return Promise.all([400, 500, 600, 700].map(async (weight) =>
      (await document.fonts.load(`${weight} 1rem "Site Sans"`, letters)).length
    ));
  }, kazakhAlphabet);
  expect(counts).toEqual([2, 2, 2, 2]);

  await page.goto('/en/#absent');
  await switcher.getByRole('link', { name: 'Русский' }).click();
  await expect(page).toHaveURL(/\/ru\/$/);
});

test.describe('language links without JavaScript', () => {
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });

  test('Privacy keeps its route when switching EN, RU, KZ and back @mobile', async ({ page }) => {
    await page.goto('/en/privacy/');
    const switcher = page.locator('[data-lang-switch]');
    for (const [code, label] of [['ru', 'Русский'], ['kk', 'Қазақша'], ['en', 'English']] as const) {
      await switcher.getByRole('link', { name: label, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/${code}/privacy/$`));
      await expect(page.locator('html')).toHaveAttribute('lang', code);
      await expect(page).toHaveTitle(getDict(code).meta.privacyTitle);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', getDict(code).meta.privacyDescription);
      await expect(page.locator('h1')).toContainText(getDict(code).privacy.titleLine2);
    }
    await page.getByRole('main').getByRole('link', { name: en.privacy.back }).click();
    await switcher.getByRole('link', { name: 'Қазақша', exact: true }).click();
    await expect(page).toHaveURL(/\/kk\/$/);
  });

  test('404 switcher keeps the error view and links to the right home', async ({ page }) => {
    const result = await page.goto('/kk/unknown-page/');
    expect(result?.status()).toBe(404);
    for (const [code, label] of [['ru', 'Русский'], ['kk', 'Қазақша'], ['en', 'English']] as const) {
      await page.locator('[data-lang-switch]').getByRole('link', { name: label }).click();
      await expect(page).toHaveURL(new RegExp(`/${code}/404/$`));
      await expect(page.locator('html')).toHaveAttribute('lang', code);
      await expect(page).toHaveTitle(getDict(code).meta.notFoundTitle);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
      await expect(page.locator('main a')).toHaveAttribute('href', `/${code}/`);
    }
  });
});

for (const width of [320, 390]) {
  test(`Russian and Kazakh home and Privacy fit at ${width}px @mobile`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 800 });
    for (const route of ['/ru/', '/kk/', '/ru/privacy/', '/kk/privacy/']) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('h1')).toBeVisible();
      const overflow = await page.locator('h1, .doc__heading .heading__line, .dock, .stat, .fcard__title, .profile__name').evaluateAll((elements, width) =>
        elements.flatMap((el) => {
          const { left, right } = el.getBoundingClientRect();
          return left < -1 || right > width + 1 || el.scrollWidth > el.clientWidth + 1 ? [el.textContent?.trim()] : [];
        }),
        width
      );
      expect(overflow, route).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(width);
    }
  });
}
