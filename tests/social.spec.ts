import { test, expect } from '@playwright/test';
import { activeSocials, hasEmail, socials } from '../src/config/site';
import { HOME } from './helpers';

test('T14 only links with a URL are rendered (no dead icons), e-mail first', async ({ page }) => {
  await page.goto(HOME);
  // the e-mail link points to #contact until the first interaction (then mailto:), see contact.spec.ts
  const expected = [...(hasEmail ? ['#contact'] : []), ...activeSocials.map((s) => s.url)];
  const cardLinks = await page.locator('.profile__social a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(cardLinks).toEqual(expected);
  const contactLinks = await page.locator('#contact .links a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(contactLinks).toEqual(expected);
  for (const empty of socials.filter((s) => !s.url)) {
    await expect(page.locator(`a[href*="${empty.id}"]`)).toHaveCount(0);
  }
  // order asked by the student: E-mail, LinkedIn, GitHub, Instagram
  await expect(page.locator('#contact .links .row-title')).toHaveText(['E-mail', 'LinkedIn', 'GitHub', 'Instagram']);
});
