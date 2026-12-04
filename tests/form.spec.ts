import { test, expect } from '@playwright/test';
import { validateContact } from '../src/lib/validate';
import { hasForm } from '../src/config/site';
import { en } from '../src/i18n/en';
import { HOME } from './helpers';

// Browser tests of the form (with a fake key, fetch mocked) are in contact.spec.ts (T21).
test.describe('T15 contact form rules', () => {
  test('validation rules (required, e-mail format, 10-2000 characters)', () => {
    expect(validateContact({ name: '', email: 'x', message: 'short' })).toEqual({ name: 'nameRequired', email: 'emailInvalid', message: 'messageShort' });
    expect(validateContact({ name: '  ', email: 'a@b', message: '1234567890' })).toEqual({ name: 'nameRequired', email: 'emailInvalid' });
    expect(validateContact({ name: 'Aida', email: 'aida@example.com', message: 'Hello, nice website!' })).toEqual({});
    expect(validateContact({ name: 'A'.repeat(101), email: 'a@b.co', message: 'x'.repeat(2001) })).toEqual({ name: 'nameRequired', message: 'messageLong' });
    expect(validateContact({ name: 'A', email: 'a@b.co', message: 'x'.repeat(2000) })).toEqual({});
  });

  test('every validation message exists in the dictionary', () => {
    for (const key of ['nameRequired', 'emailInvalid', 'messageShort', 'messageLong'] as const) expect(en.form.errors[key]).toBeTruthy();
  });

  test('without a Web3Forms key the form is not rendered, the e-mail row stays', async ({ page }) => {
    await page.goto(HOME);
    await expect(page.locator('[data-contact-form]')).toHaveCount(hasForm ? 1 : 0);
    await expect(page.locator('#contact form')).toHaveCount(hasForm ? 1 : 0);
    await expect(page.locator('#contact [data-email-link]')).toHaveCount(1);
    if (!hasForm) await expect(page.locator('#contact .privacy-note')).toContainText(en.contact.privacyNoteNoForm);
  });
});
