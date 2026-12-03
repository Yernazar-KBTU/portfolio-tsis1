import { test, expect } from '@playwright/test';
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
