import { test, expect } from '@playwright/test';

test('T02 root redirects to /en/ with meta refresh and a visible link', async ({ page, request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toMatch(/http-equiv="refresh"[^>]*url=\/en\//);
  expect(html).toContain('href="/en/"');
  await page.goto('/');
  await page.waitForURL(/\/en\/$/);
});
