import { test, expect } from '@playwright/test';
import { HOME } from './helpers';

test.describe('T07 mobile navigation (icon dock)', () => {
  test('dock is visible, fits and works by keyboard and touch-size targets @mobile', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(HOME);
    const dock = page.locator('.dock');
    await expect(dock).toBeVisible();
    const box = (await dock.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    // every item has an accessible name and a target of at least 36x36 px
    const links = page.locator('.dock__link');
    for (let i = 0; i < (await links.count()); i++) {
      await expect(links.nth(i)).toHaveAttribute('aria-label', /\S/);
      const b = (await links.nth(i).boundingBox())!;
      expect(b.width).toBeGreaterThanOrEqual(36);
      expect(b.height).toBeGreaterThanOrEqual(36);
    }
    // keyboard: skip link, then the dock items in order; Enter follows the link
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(links.first()).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(links.nth(2)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#projects$/);
    await expect(page.locator('#projects')).toBeInViewport({ ratio: 0.05 });
  });

  test('dock stays reachable after scrolling (fixed) @mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(HOME);
    await page.evaluate(() => window.scrollTo(0, 4000));
    await expect(page.locator('.dock')).toBeInViewport();
  });
});
