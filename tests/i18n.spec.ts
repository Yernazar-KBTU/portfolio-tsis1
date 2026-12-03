import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { flattenKeys, HOME } from './helpers';
import { en } from '../src/i18n/en';
import { locales } from '../src/i18n/config';

test.describe('T08 i18n', () => {
  test('every locale file has exactly the keys of en.ts', async () => {
    const dir = path.resolve('src/i18n');
    const files = fs.readdirSync(dir).filter((f) => /^[a-z]{2}\.ts$/.test(f));
    expect(files).toContain('en.ts');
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

  test('every value in en.ts is a non-empty string', async () => {
    const walk = (v: unknown, p: string): string[] =>
      typeof v === 'string' ? (v.trim() ? [] : [p]) : Object.entries(v as object).flatMap(([k, x]) => walk(x, `${p}.${k}`));
    expect(walk(en, 'en')).toEqual([]);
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
