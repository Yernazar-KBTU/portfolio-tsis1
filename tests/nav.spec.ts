import { test, expect } from '@playwright/test';
import { HOME } from './helpers';

test.describe('T03 navigation', () => {
  test('every dock link targets an existing section and scrolls it into view', async ({ page }) => {
    await page.goto(HOME);
    const links = page.locator('.dock__link');
    const count = await links.count();
    expect(count).toBe(6);
    for (let i = 0; i < count; i++) {
      const href = (await links.nth(i).getAttribute('href'))!;
      expect(href).toMatch(/^#/);
      const target = page.locator(href);
      await expect(target).toHaveCount(1);
      await links.nth(i).click();
      await expect(page).toHaveURL(new RegExp(`${href}$`));
      await expect(target).toBeInViewport({ ratio: 0.1 });
    }
  });

  test('hero cards link to their sections', async ({ page }) => {
    await page.goto(HOME);
    await page.locator('.fcard--orange').click();
    await expect(page.locator('#teaching')).toBeInViewport({ ratio: 0.1 });
    await page.locator('.fcard--lime').click();
    await expect(page.locator('#projects')).toBeInViewport({ ratio: 0.1 });
  });

  test('dock on the privacy page leads back to the home sections', async ({ page }) => {
    await page.goto('/en/privacy/');
    await page.locator('.dock__link[aria-label="Projects"]').click();
    await page.waitForURL(/\/en\/#projects$/);
    await expect(page.locator('#projects')).toBeInViewport({ ratio: 0.1 });
  });
});
