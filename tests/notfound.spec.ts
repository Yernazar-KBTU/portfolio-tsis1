import { test, expect } from '@playwright/test';

test('T10 unknown URL returns the custom 404 page with a way home', async ({ page }) => {
  const res = await page.goto('/en/this-page-does-not-exist/');
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toContainText(/not/i);
  await expect(page).toHaveTitle(/not found/i);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await page.locator('main a[href="/en/"]').click();
  await page.waitForURL(/\/en\/$/);
});
