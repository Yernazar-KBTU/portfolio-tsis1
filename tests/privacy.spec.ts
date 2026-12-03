import { test, expect } from '@playwright/test';
import { HOME } from './helpers';

test('T16 privacy page reachable from footer and contact, with content', async ({ page }) => {
  await page.goto(HOME);
  await expect(page.locator('#contact a[href="/en/privacy/"]')).toHaveCount(1);
  await page.locator('footer a[href="/en/privacy/"]').click();
  await page.waitForURL(/\/en\/privacy\/$/);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('main')).toContainText(/cookies/i);
  await expect(page.locator('main h2')).toHaveCount(5);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
