import { test, expect } from '@playwright/test';
import { buildMailto, validateContact } from '../src/lib/validate';
import { hasEmail } from '../src/config/site';
import { en } from '../src/i18n/en';
import { HOME } from './helpers';

test.describe('T15 contact form', () => {
  test('validation rules', () => {
    expect(validateContact({ name: '', email: 'x', message: 'short' })).toEqual({ name: 'nameRequired', email: 'emailInvalid', message: 'messageShort' });
    expect(validateContact({ name: '  ', email: 'a@b', message: '1234567890' })).toEqual({ name: 'nameRequired', email: 'emailInvalid' });
    expect(validateContact({ name: 'Aida', email: 'aida@example.com', message: 'Hello, nice website!' })).toEqual({});
    expect(validateContact({ name: 'A'.repeat(101), email: 'a@b.co', message: 'x'.repeat(2001) })).toEqual({ name: 'nameRequired', message: 'messageShort' });
  });

  test('mailto URL encodes user input (no header injection)', () => {
    const url = buildMailto('me@example.com', 'Hi', { name: 'Eve\r\nBcc: x@y.z', email: 'eve@example.com', message: 'Hello & bye?\nline2' });
    expect(url.startsWith('mailto:me@example.com?subject=Hi&body=')).toBe(true);
    expect(url).not.toMatch(/[\r\n]/);
    expect(url).not.toContain('&bcc=');
    expect(decodeURIComponent(url.split('body=')[1])).toContain('Hello & bye?');
  });

  test('every validation message exists in the dictionary', () => {
    for (const key of ['nameRequired', 'emailInvalid', 'messageShort'] as const) expect(en.form.errors[key]).toBeTruthy();
  });

  test('form is rendered only when an e-mail is configured', async ({ page }) => {
    await page.goto(HOME);
    await expect(page.locator('[data-contact-form]')).toHaveCount(hasEmail ? 1 : 0);
    if (!hasEmail) await expect(page.locator('#contact')).not.toContainText(/@/);
  });
});
