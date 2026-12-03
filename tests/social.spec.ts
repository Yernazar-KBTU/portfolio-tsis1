import { test, expect } from '@playwright/test';
import { activeSocials, socials } from '../src/config/site';
import { HOME } from './helpers';

test('T14 only social links with a URL are rendered (no dead icons)', async ({ page }) => {
  await page.goto(HOME);
  const cardLinks = await page.locator('.profile__social a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(cardLinks).toEqual(activeSocials.map((s) => s.url));
  const contactLinks = await page.locator('#contact .links a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(contactLinks).toEqual(activeSocials.map((s) => s.url));
  for (const empty of socials.filter((s) => !s.url)) {
    await expect(page.locator(`a[href*="${empty.id}"]`)).toHaveCount(0);
  }
});
