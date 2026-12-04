import { test, expect, type Page } from '@playwright/test';
import { HOME } from './helpers';

// T19 smooth section jumps (decision D14)
const DOCK = 96; // html { scroll-padding-top }
const sectionTop = (page: Page, id: string) =>
  page.evaluate((id) => document.getElementById(id)!.getBoundingClientRect().top, id);

// Record window.scrollY once per animation frame.
const startSampler = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __ys: number[] };
    w.__ys = [];
    const loop = () => {
      w.__ys.push(Math.round(window.scrollY));
      if (w.__ys.length < 240) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
const samples = (page: Page) => page.evaluate(() => (window as unknown as { __ys: number[] }).__ys);

test.describe('T19 smooth scroll to sections', () => {
  test('dock click glides over several frames, lands at the dock offset, updates URL and focus', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(HOME, { waitUntil: 'networkidle' });
    await startSampler(page);
    await page.locator('.dock__link[data-dock-target="projects"]').click();

    await expect(page).toHaveURL(/#projects$/);
    await expect.poll(() => sectionTop(page, 'projects'), { timeout: 4000 }).toBeGreaterThanOrEqual(DOCK - 4);
    await expect.poll(() => sectionTop(page, 'projects'), { timeout: 4000 }).toBeLessThanOrEqual(DOCK + 4);
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('projects-title');

    const ys = await samples(page);
    const moving = ys.filter((y, i) => i > 0 && y !== ys[i - 1]);
    const total = Math.abs(ys[ys.length - 1] - ys[0]);
    const biggestStep = Math.max(...ys.slice(1).map((y, i) => Math.abs(y - ys[i])));
    expect(total).toBeGreaterThan(500);
    expect(moving.length, 'frames in which the page moved').toBeGreaterThanOrEqual(10);
    expect(biggestStep, 'no single-frame jump').toBeLessThan(total * 0.5);
  });

  test('Back after a section jump returns to the previous URL', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(HOME, { waitUntil: 'networkidle' });
    await page.locator('.dock__link[data-dock-target="skills"]').click();
    await expect(page).toHaveURL(/#skills$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/en\/$/);
  });

  test('reduced motion: the jump is instant', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(HOME);
    await page.locator('.dock__link[data-dock-target="projects"]').click();
    // already in place on the next frame
    const top = await page.evaluate(
      () => new Promise<number>((r) => requestAnimationFrame(() => r(document.getElementById('projects')!.getBoundingClientRect().top)))
    );
    expect(Math.abs(top - DOCK)).toBeLessThanOrEqual(4);
    await expect(page).toHaveURL(/#projects$/);
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('projects-title');
  });

  test('opening /en/#projects lands at the section', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(`${HOME}#projects`, { waitUntil: 'networkidle' });
    await expect.poll(() => sectionTop(page, 'projects'), { timeout: 3000 }).toBeGreaterThanOrEqual(DOCK - 4);
    expect(await sectionTop(page, 'projects')).toBeLessThanOrEqual(DOCK + 4);
  });
});
