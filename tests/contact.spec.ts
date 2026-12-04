import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { en } from '../src/i18n/en';
import { distHtmlFiles, FORM_BASE, HOME, PLAIN_EMAIL } from './helpers';

const c = en.contact;
const f = en.form;
const ENDPOINT = 'https://api.web3forms.com/submit';

test.describe('T20 e-mail and Instagram links', () => {
  test('built files never contain the plain address or a plain mailto:', () => {
    const files = [...distHtmlFiles(), ...fs.readdirSync('dist/_astro').filter((n) => n.endsWith('.js')).map((n) => path.join('dist/_astro', n))];
    expect(files.length).toBeGreaterThan(3);
    for (const file of files) {
      const text = fs.readFileSync(file, 'utf8');
      expect(text, file).not.toContain(PLAIN_EMAIL);
      expect(text, file).not.toMatch(/mailto:y_/);
    }
  });

  test('rows and card icons have the right accessible names', async ({ page }) => {
    await page.goto(HOME);
    const contact = page.locator('#contact');
    await expect(contact.getByRole('link', { name: `E-mail ${PLAIN_EMAIL}`, exact: true })).toHaveCount(1);
    await expect(contact.getByRole('link', { name: `Instagram @e.haitani ${en.a11y.newTab}`, exact: true })).toHaveAttribute(
      'href',
      'https://www.instagram.com/e.haitani/'
    );
    const card = page.locator('.profile__social');
    await expect(card.getByRole('link', { name: 'E-mail', exact: true })).toHaveCount(1);
    await expect(card.getByRole('link', { name: `Instagram ${en.a11y.newTab}`, exact: true })).toHaveCount(1);
    // the card icons share one size and colour
    const boxes = await card.locator('a').evaluateAll((as) =>
      as.map((a) => {
        const svg = a.querySelector('svg')!;
        return `${svg.getAttribute('width')}x${svg.getAttribute('height')} ${getComputedStyle(a).color}`;
      })
    );
    expect(new Set(boxes).size).toBe(1);
  });

  test('mailto: is assembled on the first interaction', async ({ page }) => {
    await page.goto(HOME);
    const row = page.locator('#contact [data-email-link]');
    await expect(row).toHaveAttribute('href', '#contact');
    await row.scrollIntoViewIfNeeded();
    await row.hover();
    await expect(row).toHaveAttribute('href', `mailto:${PLAIN_EMAIL}`);
    const icon = page.locator('.profile__social [data-email-link]');
    await icon.focus();
    await expect(icon).toHaveAttribute('href', `mailto:${PLAIN_EMAIL}`);
  });

  test('Copy writes the address to the clipboard and announces "Copied" for 2 s', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(HOME);
    const btn = page.getByRole('button', { name: c.copyLabel });
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    const status = page.locator('#contact [data-copy-status]');
    await expect(status).toHaveText(c.copied);
    await expect(status).toHaveAttribute('aria-live', 'polite');
    await expect(btn).toHaveText(c.copied);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(PLAIN_EMAIL);
    await expect(btn).toHaveText(c.copy, { timeout: 3000 });
  });

  test('without JS the address is readable text with " [at] " and nothing is broken', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(HOME);
    const row = page.locator('#contact [data-email-link]');
    await expect(row).not.toHaveAttribute('href', /./);
    await expect(row).toContainText('y_altynbekov [at] kbtu.kz');
    await expect(row.locator('.row__arrow')).toBeHidden();
    await expect(page.locator('[data-email-copy]')).toBeHidden();
    await expect(page.locator('.profile__social [data-email-link]')).toHaveAttribute('href', '#contact');
    await ctx.close();
  });
});

test.describe('T21 contact form (build with a test key, fetch mocked)', () => {
  test.skip(!FORM_BASE, 'needs the local build with a test key');

  let requests: Record<string, unknown>[];
  async function mockApi(page: Page, status: number, body: object, delay = 0) {
    requests = [];
    await page.route(ENDPOINT, async (route) => {
      requests.push(route.request().postDataJSON());
      if (delay) await new Promise((r) => setTimeout(r, delay));
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body), headers: { 'access-control-allow-origin': '*' } });
    });
  }
  async function openForm(page: Page) {
    // safety net: nothing may leave for the real service
    await page.context().route('**/*web3forms.com/**', (route) => route.abort());
    await page.goto(`${FORM_BASE}/en/`);
    const form = page.locator('[data-contact-form]');
    await form.scrollIntoViewIfNeeded();
    return form;
  }
  async function fill(page: Page, name: string, email: string, message: string) {
    await page.getByLabel(f.nameLabel, { exact: true }).fill(name);
    await page.getByLabel(f.emailLabel, { exact: true }).fill(email);
    await page.getByLabel(f.messageLabel, { exact: true }).fill(message);
  }

  test('markup: visible labels, post target, key, honeypot hidden and out of the Tab order', async ({ page }) => {
    const form = await openForm(page);
    await expect(form).toHaveAttribute('action', ENDPOINT);
    await expect(form).toHaveAttribute('method', 'post');
    await expect(form.locator('input[name="access_key"]')).toHaveAttribute('value', /^[0-9a-f-]{36}$/);
    for (const label of [f.nameLabel, f.emailLabel, f.messageLabel]) await expect(form.locator('label', { hasText: label }).first()).toBeVisible();
    await expect(page.getByLabel(f.emailLabel, { exact: true })).toHaveAttribute('type', 'email');
    const hp = form.locator('input[name="botcheck"]');
    await expect(hp).toHaveAttribute('tabindex', '-1');
    await expect(hp).toHaveAttribute('autocomplete', 'off');
    await expect(form.locator('.form__hp')).toHaveAttribute('aria-hidden', 'true');
    const box = await form.locator('.form__hp').boundingBox();
    expect(box!.width).toBeLessThanOrEqual(1);
    expect(box!.height).toBeLessThanOrEqual(1);
    // without JS the browser validates (no novalidate in the HTML); with JS the script does
    expect(await form.evaluate((el: HTMLFormElement) => el.noValidate)).toBe(true);
    const html = await (await page.request.get(`${FORM_BASE}/en/`)).text();
    expect(html).not.toMatch(/<form[^>]*novalidate/);
  });

  test('required and format errors next to the fields, aria-invalid, focus on the first invalid field', async ({ page }) => {
    const form = await openForm(page);
    await mockApi(page, 200, { success: true });
    await form.getByRole('button', { name: f.submit }).click();
    await expect(page.locator('#cf-name-err')).toHaveText(f.errors.nameRequired);
    await expect(page.locator('#cf-email-err')).toHaveText(f.errors.emailInvalid);
    await expect(page.locator('#cf-message-err')).toHaveText(f.errors.messageShort);
    await expect(page.locator('#cf-name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#cf-name')).toBeFocused();
    await fill(page, 'Aida', 'not-an-email', 'short');
    await form.getByRole('button', { name: f.submit }).click();
    await expect(page.locator('#cf-name')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#cf-email')).toBeFocused();
    await expect(page.locator('#cf-email')).toHaveAccessibleDescription(f.errors.emailInvalid);
    expect(requests).toHaveLength(0);
  });

  test('success: sending state, JSON to Web3Forms, thank-you message in a live region, form reset', async ({ page }) => {
    const form = await openForm(page);
    await mockApi(page, 200, { success: true, message: 'Email sent successfully!' }, 600);
    await fill(page, 'Aida', 'aida@example.com', 'Hello, I liked your exam-prep websites!');
    await form.getByRole('button', { name: f.submit }).click();
    const submit = form.locator('[data-submit]');
    await expect(submit).toBeDisabled();
    await expect(submit).toHaveText(f.sending);
    await expect(form).toHaveAttribute('aria-busy', 'true');
    const status = form.locator('[data-form-status]');
    await expect(status).toHaveText(f.success);
    await expect(status).toHaveAttribute('aria-live', 'polite');
    await expect(submit).toBeEnabled();
    await expect(page.locator('#cf-message')).toHaveValue('');
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({ name: 'Aida', email: 'aida@example.com', subject: f.subject, from_name: f.fromName });
    expect(requests[0].access_key).toMatch(/^[0-9a-f-]{36}$/);
    expect(requests[0]).not.toHaveProperty('botcheck');
    expect(requests[0]).not.toHaveProperty('redirect');
  });

  test('error: message plus the e-mail address as a fallback', async ({ page }) => {
    const form = await openForm(page);
    await mockApi(page, 400, { success: false, message: 'Invalid access key' });
    await fill(page, 'Aida', 'aida@example.com', 'Hello, I liked your website!');
    await form.getByRole('button', { name: f.submit }).click();
    const status = form.locator('[data-form-status]');
    await expect(status).toContainText(f.error);
    await expect(status.locator('a')).toHaveAttribute('href', `mailto:${PLAIN_EMAIL}`);
    await expect(page.locator('#cf-message')).toHaveValue('Hello, I liked your website!');
  });

  test('under the production CSP the form posts without violations; axe finds no serious issues', async ({ page }) => {
    const csp = fs
      .readFileSync('dist-formtest/.htaccess', 'utf8')
      .match(/Content-Security-Policy "([^"]+)"/)![1]
      .replace(' upgrade-insecure-requests', '');
    await page.context().route(`${FORM_BASE}/**`, async (route) => {
      const res = await route.fetch();
      const headers = { ...res.headers() };
      if ((headers['content-type'] ?? '').includes('text/html')) headers['content-security-policy'] = csp;
      await route.fulfill({ response: res, headers });
    });
    const violations: string[] = [];
    await page.exposeFunction('reportViolation', (v: string) => violations.push(v));
    await page.addInitScript(() =>
      document.addEventListener('securitypolicyviolation', (e) =>
        (window as unknown as { reportViolation: (s: string) => void }).reportViolation(`${e.violatedDirective} ${e.blockedURI}`)
      )
    );
    const form = await openForm(page);
    await mockApi(page, 200, { success: true });
    await form.getByRole('button', { name: f.submit }).click(); // show the error state for axe
    const axe = await new AxeBuilder({ page }).include('#contact').analyze();
    expect(axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
    await fill(page, 'Aida', 'aida@example.com', 'Hello, nice website!');
    await form.getByRole('button', { name: f.submit }).click();
    await expect(form.locator('[data-form-status]')).toHaveText(f.success);
    expect(requests).toHaveLength(1);
    expect(violations).toEqual([]);
  });

  test('no-JS thank-you line appears only when the page is opened at #form-sent', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(`${FORM_BASE}/en/`);
    await expect(page.locator('#form-sent')).toBeHidden();
    await page.goto(`${FORM_BASE}/en/?sent=1#form-sent`);
    await expect(page.locator('#form-sent')).toBeVisible();
    await expect(page.locator('#form-sent')).toHaveText(f.success);
    await ctx.close();
  });
});
