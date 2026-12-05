import { test, expect, type Page } from '@playwright/test';
import { HOME, WIDTHS } from './helpers';

test.describe('T05/T06 responsive layout', () => {
  for (const width of WIDTHS) {
    test(`no horizontal scroll and full-page screenshot at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 800 ? 800 : 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' }); // stable screenshots
      await page.goto(HOME, { waitUntil: 'networkidle' });
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth
      }));
      expect(scrollWidth, `overflow at ${width}px`).toBeLessThanOrEqual(clientWidth);
      // nothing sticks out of the viewport on the right
      const offenders = await page.evaluate((w) =>
        [...document.querySelectorAll('body *')]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            if (!(r.width > 0 && r.right > w + 1) || getComputedStyle(el).position === 'fixed') return false;
            // decoration clipped inside a card does not overflow the page
            for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
              if (getComputedStyle(p).overflowX !== 'visible') return false;
            }
            return true;
          })
          .map((el) => `${el.tagName}.${el.getAttribute('class') ?? ''}`)
          .slice(0, 5), clientWidth);
      expect(offenders).toEqual([]);
      if (width !== 320) await page.screenshot({ path: `tests/results/screens/home_${width}.png`, fullPage: true });
    });
  }

  test('two-column layout with sticky card on desktop, one column on phones', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(HOME);
    expect(await page.locator('aside.profile').evaluate((el) => getComputedStyle(el).position)).toBe('sticky');
    const card = await page.locator('aside.profile').boundingBox();
    const main = await page.locator('main').boundingBox();
    expect(main!.x).toBeGreaterThan(card!.x + card!.width);
    await page.setViewportSize({ width: 390, height: 844 });
    const card2 = await page.locator('aside.profile').boundingBox();
    const main2 = await page.locator('main').boundingBox();
    expect(main2!.y).toBeGreaterThan(card2!.y + card2!.height - 1);
  });
});

const localizedWidths = [320, 390, 561, 768, 1024, 1080, 1280, 1440, 1920];
const homeCopy = [
  'main .heading__line',
  '.stat__value, .stat__label, .fcard__title',
  '.hcard__name, .hcard__text, #subjects .chip',
  '#teaching .row-title, .proof__value, .proof__label',
  '#projects .row-title, #projects .row-sub',
  '#skills .use-title, #skills .setup-devices li, #skills .tech-name, #skills .ai-name',
  '#skills p.use-note, #skills .ai-skills li, #skills .language-code, #skills .language-copy span',
  '#milestones .row-title, .profile__name, .profile__bio'
].join(', ');

async function checkTextBounds(page: Page, selectors: string) {
  const offenders = await page.locator(selectors).evaluateAll((elements) =>
    elements.flatMap((el) => {
      const bounds = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const card = el.closest('.hcard, .fcard, .profile__card, .proof, .row__body, .prow__main, .prow__meta, .use-tile, .use-panel');
      const cardBounds = card?.getBoundingClientRect();
      const cardStyle = card && getComputedStyle(card);
      const left = Math.max(
        0,
        bounds.left + parseFloat(style.paddingLeft),
        cardBounds && cardStyle ? cardBounds.left + parseFloat(cardStyle.paddingLeft) : 0
      );
      const right = Math.min(
        document.documentElement.clientWidth,
        bounds.right - parseFloat(style.paddingRight),
        cardBounds && cardStyle ? cardBounds.right - parseFloat(cardStyle.paddingRight) : Infinity
      );
      const range = document.createRange();
      range.selectNodeContents(el);
      const clipBounds = card?.matches('.hcard, .fcard, .profile__card, .proof') ? cardBounds : undefined;
      return [...range.getClientRects()].some((r) => r.left < left - 1 || r.right > right + 1 ||
        (clipBounds && (r.top < clipBounds.top || r.bottom > clipBounds.bottom)))
        ? [el.textContent?.trim()]
        : [];
    })
  );
  expect(offenders).toEqual([]);
}

async function checkWords(page: Page, selector: string) {
  const split = await page.locator(selector).evaluateAll((elements) =>
    elements.flatMap((el) => {
      const node = el.firstChild!;
      const range = document.createRange();
      return [...node.textContent!.matchAll(/\p{L}+(?:\u00a0\p{L}+)*/gu)].flatMap((word) => {
        range.setStart(node, word.index!);
        range.setEnd(node, word.index! + word[0].length);
        const rects = [...range.getClientRects()];
        return rects.some((rect) => Math.abs(rect.top - rects[0].top) > 1) ? [word[0]] : [];
      });
    })
  );
  expect(split).toEqual([]);
}

async function checkSingleLine(page: Page, selector: string) {
  const { height, lineHeight } = await page.locator(selector).evaluate((el) => ({
    height: el.getBoundingClientRect().height,
    lineHeight: parseFloat(getComputedStyle(el).lineHeight)
  }));
  expect(height, selector).toBeLessThanOrEqual(lineHeight + 1);
}

const courseNames = {
  ru: 'Объектно-ориентированное программирование и проектирование',
  kk: 'Объектіге бағытталған бағдарламалау және жобалау'
};

test.describe('localized headings and card text', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const locale of ['en', 'ru', 'kk'] as const) {
    for (const width of localizedWidths) {
      test(`${locale} home and Privacy fit at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}/#skills`);
        await page.evaluate(() => document.fonts.ready);
        await checkTextBounds(page, homeCopy);
        await checkWords(page, 'main .heading__line, .hcard__name, .stat__label, .fcard__title, #skills .languages-panel .use-title');
        await expect(page.locator('#skills .language-tile')).toHaveCount(3);
        await expect(page.locator('#skills .language-note')).toBeVisible();

        const profile = (await page.locator('.profile').boundingBox())!;
        const main = (await page.locator('main').boundingBox())!;
        if (width >= 1080) {
          expect(main.x).toBeGreaterThan(profile.x + profile.width);
        } else {
          expect(main.y).toBeGreaterThan(profile.y + profile.height);
        }

        if (locale !== 'en') {
          await expect(page.locator('.hcard').nth(2).locator('.hcard__name')).toHaveText(courseNames[locale]);
          await checkSingleLine(page, '#about-title .heading__text');
          if (width >= 1080) {
            await checkSingleLine(page, '#hero-title .heading__line--ghost');
          }
        }

        await page.goto(`/${locale}/privacy/`);
        await page.evaluate(() => document.fonts.ready);
        await checkTextBounds(page, 'h1 .heading__line, .doc__section h2, .doc__section p');
        await checkWords(page, 'h1 .heading__line');
      });
    }
  }

  test('the dock clears the hero when following the anchor and switching language', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/ru/');
    await page.locator('.dock [href="#top"]').click();
    await expect(page).toHaveURL(/\/ru\/#top$/);
    await expect.poll(async () => (await page.locator('#hero-title').boundingBox())!.y)
      .toBeGreaterThan((await page.locator('.dock').boundingBox())!.height + 20);

    await page.locator('.lang a[hreflang="kk"]').click();
    await expect(page).toHaveURL(/\/kk\/#top$/);
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(async () => (await page.locator('#hero-title').boundingBox())!.y)
      .toBeGreaterThan((await page.locator('.dock').boundingBox())!.height + 20);
    await expect(page.locator('#hero-title')).toBeInViewport();
  });

  for (const locale of ['ru', 'kk']) {
    test(`${locale} reflows with a 200% root font size on a small screen`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(`/${locale}/`);
      // CSSOM instead of an injected <style>: the live site's CSP (style-src 'self') blocks inline style tags.
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      await page.evaluate(() => document.fonts.ready);
      await checkTextBounds(page, homeCopy);
      await page.goto(`/${locale}/privacy/`);
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      await page.evaluate(() => document.fonts.ready);
      await checkTextBounds(page, 'h1 .heading__line, .doc__section h2, .doc__section p');
    });
  }
});
