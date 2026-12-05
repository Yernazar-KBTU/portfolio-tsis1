import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { HOME } from './helpers';

// T22 contextual KBTU theme (decision D22): Education + Subjects switch the accent tokens to the KBTU
// palette and the profile card to the KBTU photo; leaving the section switches back.
const GOLD = 'rgb(232, 182, 74)';
const TEAL = 'rgb(63, 193, 201)';

const state = (page: Page) =>
  page.evaluate(() => {
    const html = document.documentElement;
    const kbtu = document.querySelector<HTMLImageElement>('.profile__img--kbtu')!;
    const own = document.querySelector<HTMLImageElement>('.profile__img:not(.profile__img--kbtu)')!;
    return {
      attr: html.getAttribute('data-theme-accent'),
      accent: getComputedStyle(html).getPropertyValue('--c-accent').trim(),
      kbtuOpacity: getComputedStyle(kbtu).opacity,
      kbtuVisibility: getComputedStyle(kbtu).visibility,
      ownVisibility: getComputedStyle(own).visibility,
      kbtuSrc: kbtu.currentSrc
    };
  });

/** Scroll so that the element's top sits at `at` (fraction of the viewport height). */
const scrollToEl = (page: Page, sel: string, at = 0.3) =>
  page.evaluate(
    ([sel, at]) => {
      const el = document.querySelector(sel as string)!;
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - innerHeight * (at as number));
    },
    [sel, at] as const
  );

test.describe('T22 KBTU theme', () => {
  test('scrolling to Education switches the palette and the photo on @mobile', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(HOME, { waitUntil: 'networkidle' });
    expect((await state(page)).attr).toBeNull();
    expect((await state(page)).kbtuSrc, 'KBTU photo is not loaded at the top (LCP)').toMatch(/^data:/);

    await scrollToEl(page, '#education');
    await expect(page.locator('html')).toHaveAttribute('data-theme-accent', 'kbtu');
    await expect.poll(async () => (await state(page)).kbtuOpacity, { timeout: 3000 }).toBe('1');
    await expect.poll(async () => (await state(page)).accent, { timeout: 3000 }).toBe(GOLD);
    const s = await state(page);
    expect(s.kbtuVisibility).toBe('visible');
    expect(s.kbtuSrc).toMatch(/kbtu-card\.(webp|jpg)$/);
  });

  test('leaving the section in either direction switches back', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(HOME, { waitUntil: 'networkidle' });
    await scrollToEl(page, '#subjects');
    await expect(page.locator('html')).toHaveAttribute('data-theme-accent', 'kbtu');

    // past the KBTU story (Skills comes after Subjects)
    await scrollToEl(page, '#skills', 0);
    await expect(page.locator('html')).not.toHaveAttribute('data-theme-accent', /.*/);
    await expect.poll(async () => (await state(page)).accent, { timeout: 3000 }).toBe(TEAL);

    // back in, then all the way up
    await scrollToEl(page, '#education');
    await expect(page.locator('html')).toHaveAttribute('data-theme-accent', 'kbtu');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('html')).not.toHaveAttribute('data-theme-accent', /.*/);
    await expect.poll(async () => (await state(page)).kbtuOpacity, { timeout: 3000 }).toBe('0');
    await expect.poll(async () => (await state(page)).accent, { timeout: 3000 }).toBe(TEAL);
    await expect.poll(async () => (await state(page)).kbtuVisibility, { timeout: 3000 }).toBe('hidden');
    expect((await state(page)).ownVisibility).toBe('visible');
  });

  test('dock jumps: Education switches on, Contact switches off', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(HOME, { waitUntil: 'networkidle' });
    await page.locator('.dock__link[data-dock-target="education"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme-accent', 'kbtu', { timeout: 4000 });
    await expect.poll(async () => (await state(page)).kbtuOpacity, { timeout: 4000 }).toBe('1');

    await page.locator('.dock__link[data-dock-target="contact"]').click();
    await expect(page).toHaveURL(/#contact$/);
    // the jump has landed (focus moves to the heading on completion)
    await expect.poll(() => page.evaluate(() => document.activeElement?.id), { timeout: 4000 }).toBe('contact-title');
    await expect.poll(async () => (await state(page)).attr, { timeout: 4000 }).toBeNull();
    await expect.poll(async () => (await state(page)).accent, { timeout: 4000 }).toBe(TEAL);

    // Back to #education restores the theme (history entry of the first jump)
    await page.goBack();
    await expect(page).toHaveURL(/#education$/);
    await expect.poll(async () => (await state(page)).attr, { timeout: 4000 }).toBe('kbtu');
  });

  test('reduced motion: instant switch, no transition', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(HOME, { waitUntil: 'networkidle' });
    await scrollToEl(page, '#education');
    await expect(page.locator('html')).toHaveAttribute('data-theme-accent', 'kbtu');
    const d = await page.evaluate(() => {
      const ms = (v: string) => Math.max(...v.split(',').map((x) => parseFloat(x) * (x.trim().endsWith('ms') ? 1 : 1000)));
      return {
        html: ms(getComputedStyle(document.documentElement).transitionDuration),
        photo: ms(getComputedStyle(document.querySelector('.profile__img--kbtu')!).transitionDuration),
        accent: getComputedStyle(document.documentElement).getPropertyValue('--c-accent').trim(),
        opacity: getComputedStyle(document.querySelector('.profile__img--kbtu')!).opacity
      };
    });
    expect(d.html).toBeLessThan(1);
    expect(d.photo).toBeLessThan(1);
    expect(d.accent).toBe(GOLD);
    expect(d.opacity).toBe('1');
  });

  test('JavaScript disabled: no theme, default photo', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${HOME}#education`);
    const s = await state(page);
    expect(s.attr).toBeNull();
    expect(s.accent).toBe(TEAL);
    expect(s.kbtuVisibility).toBe('hidden');
    expect(s.ownVisibility).toBe('visible');
    await ctx.close();
  });

  test('axe with the theme forced on: no serious or critical issues @mobile', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // settled colours
    await page.goto(HOME);
    await page.evaluate(() => document.documentElement.setAttribute('data-theme-accent', 'kbtu'));
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-accent').trim())).toBe(GOLD);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
    const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
  });

  test('every locale has the KBTU photo with a localized alt', async ({ page }) => {
    const alts: string[] = [];
    for (const [lang, word] of [['en', 'KBTU'], ['ru', 'КБТУ'], ['kk', 'ҚБТУ']] as const) {
      await page.goto(`/${lang}/`);
      const img = page.locator('.profile__img--kbtu');
      await expect(img).toHaveCount(1);
      const alt = (await img.getAttribute('alt')) ?? '';
      expect(alt, lang).toContain(word);
      expect(await img.getAttribute('data-src')).toBe('/images/kbtu-card.jpg');
      alts.push(alt);
    }
    expect(new Set(alts).size).toBe(3);
  });

  for (const width of [390, 768, 1440]) {
    test(`no horizontal scroll with the theme on at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(HOME);
      // Re-scroll until the theme is on: under a fully parallel run a late layout refresh can move Education
      // after a single scroll (seen once on 2026-12-05). The trigger itself is covered by the tests above.
      await expect(async () => {
        await scrollToEl(page, '#education');
        await expect(page.locator('html')).toHaveAttribute('data-theme-accent', 'kbtu', { timeout: 1000 });
      }).toPass({ timeout: 10_000 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
