// T8 launch evidence, second set: eleven DIFFERENT views of the deployed site, each in a browser frame.
//   node scripts/live-shots.mjs [baseUrl]      (default https://yernazar.freedev.app)
// Each context first opens /en/ once to pass the host's one-time JavaScript cookie check (InfinityFree,
// the same way tests/live-setup.ts does), then loads the page of the shot. Headless browsers have no
// address bar, so the frame (padlock + URL) is drawn here around the real screenshot; the padlock is drawn
// only when that response came over HTTPS with a certificate the browser accepted. Output:
// docs/report/launch/shots/NN-*.png (framed), shots/raw/ (unframed), shots.json (URL, status, TLS, check).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit, devices } from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));
const base = (process.argv[2] ?? 'https://yernazar.freedev.app').replace(/\/$/, '');
const out = path.join(root, 'docs/report/launch/shots');
const rawDir = path.join(out, 'raw');
fs.mkdirSync(rawDir, { recursive: true });

const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
const phone = { ...devices['iPhone 13'] }; // 390 x 664 viewport, WebKit
const lang = { en: 'English', ru: 'Russian', kk: 'Kazakh' };

/** Scroll in small wheel steps (like a reader, so scroll-triggered reveals run) until the element's top sits
 *  `offset` px below the top of the viewport; a last exact jump corrects the rest. */
const scrollTo = async (page, sel, offset = 0) => {
  const target = () => page.evaluate(([s, o]) => document.querySelector(s).getBoundingClientRect().top - o, [sel, offset]);
  for (let i = 0; i < 80; i += 1) {
    const d = await target();
    if (Math.abs(d) < 30) break;
    const step = Math.sign(d) * Math.min(Math.abs(d), 280);
    // mobile WebKit has no wheel events: there the page scrolls natively, in the same small steps
    if (page.context()._isMobile) await page.evaluate((y) => window.scrollBy(0, y), step);
    else await page.mouse.wheel(0, step);
    await page.waitForTimeout(120);
  }
  // Lenis keeps easing after the last wheel step: correct with small wheel steps until the position holds.
  for (let i = 0; i < 12; i += 1) {
    await page.waitForTimeout(700);
    const d = await target();
    if (Math.abs(d) < 12) break;
    if (page.context()._isMobile) await page.evaluate((y) => window.scrollBy(0, y), d);
    else await page.mouse.wheel(0, d);
  }
};
const settle = async (page, ms = 1400) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(ms);
};

// Every shot: file, device, locale, path, what it shows, and how to prepare the page; `check` must return true.
const shots = [
  { id: '01-desktop-en-hero', dev: 'desktop', l: 'en', p: '/en/', what: 'hero with the profile card, first screen',
    prep: async (page) => settle(page),
    check: (page) => page.locator('.profile').first().isVisible() },
  { id: '02-desktop-en-projects-preview', dev: 'desktop', l: 'en', p: '/en/', what: 'Projects with the cursor-following preview open over a hovered row',
    prep: async (page) => {
      await scrollTo(page, '#projects-title', 150);
      await settle(page, 1600);
      const rows = page.locator('#projects .prow[data-preview]');
      const box = await rows.nth(1).boundingBox();
      await page.mouse.move(box.x + box.width * 0.55, box.y + box.height / 2 - 30, { steps: 4 });
      await page.mouse.move(box.x + box.width * 0.55, box.y + box.height / 2, { steps: 10 });
      await page.waitForTimeout(1800);
    },
    check: (page) => page.evaluate(() => {
      const pp = document.querySelector('[data-pp]');
      const card = pp?.querySelector('.pp__card');
      const r = card?.getBoundingClientRect();
      const img = pp?.querySelector('img:not([data-src])');
      return !!(r && r.width > 100 && getComputedStyle(card).opacity !== '0' && img?.complete && img.naturalWidth > 0);
    }) },
  { id: '03-desktop-en-education-kbtu', dev: 'desktop', l: 'en', p: '/en/', what: 'Education with the KBTU theme active (KBTU photo on the profile card, gold accent)',
    prep: async (page) => {
      await scrollTo(page, '#education', 200);
      await settle(page, 2400);
    },
    check: (page) => page.evaluate(() => {
      const img = document.querySelector('.profile__img--kbtu');
      return document.documentElement.dataset.themeAccent === 'kbtu' && getComputedStyle(img).opacity === '1' && /kbtu-card/.test(img.currentSrc);
    }) },
  { id: '04-desktop-en-skills', dev: 'desktop', l: 'en', p: '/en/', what: 'What I Use (skills and tools)',
    prep: async (page) => { await scrollTo(page, '#skills-title', 130); await settle(page, 2500); },
    check: (page) => page.locator('#skills-title').isVisible() },
  { id: '05-desktop-en-contact', dev: 'desktop', l: 'en', p: '/en/', what: 'Contact ("Let\'s connect")',
    prep: async (page) => { await scrollTo(page, '#contact-title', 130); await settle(page, 2500); },
    check: (page) => page.locator('#contact-title').isVisible() },
  { id: '06-desktop-ru-about', dev: 'desktop', l: 'ru', p: '/ru/', what: 'About section',
    prep: async (page) => { await scrollTo(page, '#about-title', 130); await settle(page, 2500); },
    check: (page) => page.evaluate(() => document.documentElement.lang === 'ru' && /[А-Яа-я]/.test(document.querySelector('#about').textContent)) },
  { id: '07-desktop-kk-subjects', dev: 'desktop', l: 'kk', p: '/kk/', what: 'Subjects section with Kazakh letters',
    prep: async (page) => { await scrollTo(page, '#subjects-title', 130); await settle(page, 2500); },
    check: (page) => page.evaluate(() => document.documentElement.lang === 'kk' && /[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(document.querySelector('#subjects').textContent)) },
  { id: '08-desktop-en-404', dev: 'desktop', l: 'en', p: '/en/this-page-does-not-exist/', status: 404, what: 'custom 404 page for an unknown URL',
    prep: async (page) => settle(page),
    check: (page) => page.evaluate(() => /404/.test(document.body.textContent)) },
  { id: '09-phone-en-hero', dev: 'phone', l: 'en', p: '/en/', what: 'hero with the dock',
    prep: async (page) => settle(page),
    check: (page) => page.locator('.dock').first().isVisible() },
  { id: '10-phone-kk-projects', dev: 'phone', l: 'kk', p: '/kk/', what: 'Projects with inline thumbnails',
    prep: async (page) => { await scrollTo(page, '#projects-title', 100); await settle(page, 2000); },
    check: (page) => page.evaluate(() => document.documentElement.lang === 'kk' && /[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(document.querySelector('#projects').textContent)) },
  { id: '11-phone-en-privacy', dev: 'phone', l: 'en', p: '/en/privacy/', what: 'Privacy page',
    prep: async (page) => settle(page),
    check: (page) => page.evaluate(() => document.querySelectorAll('h1').length === 1) }
];

const results = [];
for (const dev of ['desktop', 'phone']) {
  const browser = await (dev === 'desktop' ? chromium : webkit).launch();
  const ctx = await browser.newContext({ ...(dev === 'desktop' ? desktop : phone), reducedMotion: 'no-preference' });
  ctx._isMobile = dev === 'phone';
  const warm = await ctx.newPage();
  await warm.goto(`${base}/en/`, { waitUntil: 'networkidle' }); // host cookie check, once per context
  await warm.close();
  for (const s of shots.filter((x) => x.dev === dev)) {
    const page = await ctx.newPage();
    const url = `${base}${s.p}`;
    const res = await page.goto(url, { waitUntil: 'networkidle' });
    await s.prep(page);
    const sec = await res.securityDetails();
    const ok = res.status() === (s.status ?? 200) && page.url() === url && url.startsWith('https://') && !!sec;
    const passed = ok && (await s.check(page));
    await page.screenshot({ path: path.join(rawDir, `${s.id}.png`) });
    results.push({
      id: s.id, device: dev === 'desktop' ? 'desktop 1440 px (Chromium)' : 'iPhone 13, 390 px (WebKit)', locale: s.l, language: lang[s.l], shows: s.what,
      url: page.url(), status: res.status(), lang: await page.getAttribute('html', 'lang'),
      tls: sec ? { protocol: sec.protocol, issuer: sec.issuer, subject: sec.subjectName } : null,
      https: ok, checked: passed, viewport: page.viewportSize(), source: 'live'
    });
    console.log(`live-shots: ${s.id} ${res.status()} ${sec ? sec.protocol : 'no TLS'} check=${passed}`);
    await page.close();
  }
  await browser.close();
}

// ---------- frames (same drawing as scripts/launch-shots.mjs) ----------
const font = (f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'public/fonts', f)).toString('base64')}) format("woff2")`;
const lock = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1F8A91" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
const warn = `<span style="color:#b3261e;font-weight:600">Not secure</span>`;
const css = `@font-face{font-family:P;font-weight:400;src:${font('poppins-latin-400-normal.woff2')}}
@font-face{font-family:P;font-weight:600;src:${font('poppins-latin-600-normal.woff2')}}
*{box-sizing:border-box;margin:0}body{background:#151312;font-family:P,sans-serif;display:inline-block;padding:28px}
.win{border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 24px 60px rgba(0,0,0,.5)}
.bar{display:flex;align-items:center;gap:8px;background:#ece9e6;padding:0 14px}
.dot{width:12px;height:12px;border-radius:50%;background:#c9c3bf}
.addr{display:flex;align-items:center;gap:8px;background:#fff;border-radius:999px;color:#151312;padding:0 14px;white-space:nowrap;overflow:hidden}
.host{font-weight:600}.path{color:#5e5757}
img{display:block}`;

const framer = await chromium.launch();
for (const r of results) {
  const u = new URL(r.url);
  const img = fs.readFileSync(path.join(rawDir, `${r.id}.png`)).toString('base64');
  const isDesk = r.device.startsWith('desktop');
  const { width: w, height: h } = r.viewport;
  const addr = `${r.https ? lock : warn}<span><span class="path">https://</span><span class="host">${u.host}</span><span class="path">${u.pathname}</span></span>`;
  const bar = isDesk
    ? `<div class="bar" style="height:44px"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="addr" style="margin-left:18px;height:28px;width:620px;font-size:14px">${addr}</span></div>`
    : `<div class="bar" style="height:56px;justify-content:center"><span class="addr" style="height:36px;width:${w - 24}px;font-size:13px">${addr}</span></div>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="win" style="width:${w}px;${isDesk ? '' : 'border-radius:28px'}">${bar}<img src="data:image/png;base64,${img}" width="${w}" height="${h}" alt=""></div></body></html>`;
  const ctx = await framer.newContext({ viewport: { width: w + 56, height: 400 }, deviceScaleFactor: isDesk ? 1 : 2 });
  const page = await ctx.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.locator('body').screenshot({ path: path.join(out, `${r.id}.png`) });
  r.framed = `shots/${r.id}.png`;
  await ctx.close();
}
await framer.close();

const record = { base, takenAt: new Date().toISOString(), note: 'Frame drawn by scripts/live-shots.mjs; the page image inside is a real screenshot of the live URL (unframed copy in shots/raw/).', shots: results };
fs.writeFileSync(path.join(out, 'shots.json'), JSON.stringify(record, null, 2) + '\n');
const bad = results.filter((r) => !r.https || !r.checked);
console.log(`live-shots: ${results.length} screenshots, ${bad.length} failed (${bad.map((b) => b.id).join(', ')})`);
process.exit(bad.length ? 1 : 0);
