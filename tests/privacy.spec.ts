import { test, expect } from '@playwright/test';
import { hasForm } from '../src/config/site';
import { en } from '../src/i18n/en';
import { FORM_BASE, HOME } from './helpers';

test('T16 privacy page reachable from footer and contact, with content', async ({ page }) => {
  await page.goto(HOME);
  await expect(page.locator('#contact a[href="/en/privacy/"]')).toHaveCount(1);
  await page.locator('footer a[href="/en/privacy/"]').click();
  await page.waitForURL(/\/en\/privacy\/$/);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('main')).toContainText(/no cookies, no analytics/i);
  // the "Contact form" section is shown only when the form exists
  await expect(page.locator('main h2')).toHaveCount(hasForm ? 6 : 5);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('T16b with the form: privacy page explains what is sent, through whom, why, how long, deletion', async ({ page }) => {
  test.skip(!FORM_BASE, 'needs the local build with a test key');
  await page.goto(`${FORM_BASE}/en/privacy/`);
  await expect(page.locator('main h2')).toHaveCount(6);
  const section = page.locator('#contact-form');
  await expect(section.locator('h2')).toHaveText(en.privacy.form.heading);
  await expect(section.locator('dt')).toHaveText(en.privacy.form.items.map((i) => i.term));
  await expect(section.locator('a[href="https://web3forms.com/privacy"]')).toHaveAttribute('rel', /noopener/);
  await expect(page.locator('main')).toContainText(/no cookies, no analytics/i);
  await page.goto(`${FORM_BASE}/en/`);
  await expect(page.locator('#contact .privacy-note')).toContainText(en.contact.privacyNote);
});
