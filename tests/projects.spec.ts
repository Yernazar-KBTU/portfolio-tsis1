import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { HOME } from './helpers';

// T18 Projects hover preview (decision D12)
const card = (page: Page) => page.locator('[data-pp-card]');
const row = (page: Page, i: number) => page.locator(`.prow[data-preview="${i}"]`);

async function hoverRow(page: Page, i: number, fx = 0.5) {
  const r = row(page, i);
  await r.scrollIntoViewIfNeeded();
  const box = (await r.boundingBox())!;
  await page.mouse.move(box.x + box.width * fx, box.y + box.height / 2, { steps: 6 });
  return box;
}

test.describe('T18 projects hover preview (desktop)', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'chromium', 'desktop pointer only'));

  test('hover shows the preview with the matching image; leaving the list hides it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(HOME, { waitUntil: 'networkidle' });
    await expect(card(page)).toBeHidden();

    await hoverRow(page, 0);
    await expect(card(page)).toBeVisible();
    await expect(page.locator('.pp__tile.is-active')).toHaveAttribute('data-key', 'voronix');
    await expect(page.locator('.pp__tile.is-active img')).toHaveAttribute('src', /\/images\/projects\/voronix\.webp$/);

    await hoverRow(page, 3);
    await expect(page.locator('.pp__tile.is-active img')).toHaveAttribute('src', /\/images\/projects\/ritm\.webp$/);

    const list = (await page.locator('[data-plist]').boundingBox())!;
    await page.mouse.move(list.x - 60, list.y + list.height / 2, { steps: 4 });
    await expect(card(page)).toBeHidden({ timeout: 2000 });
  });

  test('no frame: every preview image fills its tile edge to edge', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // no scale transition: measure the settled card
    await page.goto(HOME);
    await hoverRow(page, 0);
    await expect(card(page)).toBeVisible();
    const gaps = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.pp__tile')].map((tile) => {
        const t = tile.getBoundingClientRect();
        const i = tile.querySelector('img')!.getBoundingClientRect();
        return { key: tile.dataset.key, dw: Math.abs(t.width - i.width), dh: Math.abs(t.height - i.height), dx: Math.abs(t.left - i.left), dy: Math.abs(t.top - i.top), padding: getComputedStyle(tile).padding };
      })
    );
    expect(gaps.length).toBe(5);
    for (const g of gaps) {
      expect(g.dw, g.key).toBeLessThanOrEqual(1);
      expect(g.dh, g.key).toBeLessThanOrEqual(1);
      expect(g.dx, g.key).toBeLessThanOrEqual(1);
      expect(g.dy, g.key).toBeLessThanOrEqual(1);
      expect(g.padding, g.key).toBe('0px');
    }
    // the card is the tile: same 16:10 box
    const c = (await card(page).boundingBox())!;
    expect(Math.abs(c.width / c.height - 1.6)).toBeLessThan(0.01);
  });

  test('keyboard focus shows the preview; the preview is aria-hidden', async ({ page }) => {
    await page.goto(HOME, { waitUntil: 'networkidle' });
    await row(page, 1).focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(row(page, 1)).toBeFocused();
    await expect(card(page)).toBeVisible();
    await expect(page.locator('.pp__tile.is-active')).toHaveAttribute('data-key', 'voronixAi');
    await expect(page.locator('[data-pp]')).toHaveAttribute('aria-hidden', 'true');
    // rows keep their own accessible link names
    await expect(row(page, 1)).toHaveAccessibleName(/VoroniX\.ai/);
  });

  test('reduced motion: the preview does not follow the mouse', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(HOME);
    const box = await hoverRow(page, 2, 0.15);
    await expect(card(page)).toBeVisible();
    const a = await card(page).boundingBox();
    await page.mouse.move(box.x + box.width * 0.8, box.y + 10, { steps: 6 });
    await page.waitForTimeout(400);
    const b = await card(page).boundingBox();
    expect(b).toEqual(a);
  });

  test('axe: no serious or critical issues with the preview open', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(HOME);
    await hoverRow(page, 0);
    await expect(card(page)).toBeVisible();
    await page.mouse.move(5, 5); // axe the settled list, not the dimmed hovered row
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
    const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([]);
  });

  test('every preview and thumbnail image returns 200 and is under 150 KB', async ({ page, request }) => {
    await page.goto(HOME);
    const urls = await page.evaluate(() => {
      const set = new Set<string>();
      document.querySelectorAll<HTMLImageElement>('[data-pp] img').forEach((i) => set.add(i.dataset.src || i.getAttribute('src')!));
      document.querySelectorAll('.pthumb source, .pthumb img').forEach((el) =>
        (el.getAttribute('srcset') || '').split(',').forEach((s) => s.trim() && set.add(s.trim().split(' ')[0]))
      );
      document.querySelectorAll('.pthumb img').forEach((el) => set.add(el.getAttribute('src')!));
      return [...set];
    });
    expect(urls.length).toBeGreaterThanOrEqual(30); // 5 projects x (1200, 960, 600) x (webp + jpg)
    for (const u of urls) {
      const res = await request.get(u);
      expect(res.status(), u).toBe(200);
      expect((await res.body()).length, u).toBeLessThan(150 * 1024);
    }
  });
});

test('T18 project images are product screenshots, not GitHub captures @mobile', async ({ page }) => {
  await page.goto(HOME);
  const imgs = await page.evaluate(() =>
    [...document.querySelectorAll('#projects img, #projects source')].map((el) => ({
      refs: [el.getAttribute('src'), el.getAttribute('data-src'), el.getAttribute('srcset')].filter(Boolean).join(' '),
      alt: el.getAttribute('alt') ?? ''
    }))
  );
  expect(imgs.length).toBeGreaterThanOrEqual(15);
  for (const { refs, alt } of imgs) {
    expect(refs, refs).not.toMatch(/github/i);
    expect(alt, alt).not.toMatch(/github|readme/i);
  }
});

test('T18 mobile: no floating preview, every row has an inline thumbnail @mobile', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'phone layout');
  await page.goto(HOME);
  await expect(card(page)).toBeHidden();
  await expect(page.locator('[data-pp]')).toBeHidden();
  const rows = page.locator('.prow');
  const n = await rows.count();
  expect(n).toBeGreaterThanOrEqual(5);
  for (let i = 0; i < n; i++) {
    const img = rows.nth(i).locator('.pthumb img');
    await img.scrollIntoViewIfNeeded();
    await expect(img).toBeVisible();
    await expect(img).toHaveAttribute('alt', /\S/);
    await expect(img).toHaveAttribute('width', '600');
    await expect(img).toHaveAttribute('height', '375');
    await expect(img).toHaveAttribute('loading', 'lazy');
    // no frame: the image fills its 16:10 thumbnail box
    const fit = await img.evaluate((el) => {
      const a = el.getBoundingClientRect();
      const b = el.closest('.pthumb')!.getBoundingClientRect();
      return Math.max(Math.abs(a.width - b.width), Math.abs(a.height - b.height), Math.abs(b.width / b.height - 1.6) * 100);
    });
    expect(fit).toBeLessThanOrEqual(1);
  }
});
