// Screenshots and the 1280x640 banner for README.md (docs/readme/).
// Needs a preview of the current build:  npx astro preview --port 4322 --ignore-lock
//   node scripts/readme-assets.mjs [baseUrl]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));
const base = process.argv[2] ?? 'http://localhost:4322';
const out = path.join(root, 'docs/readme');
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();

async function shot(name, url, { width, height, mobile = false, motion = false, before } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: motion ? 'no-preference' : 'reduce'
  });
  const page = await ctx.newPage();
  await page.goto(base + url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  if (before) await before(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(out, name) });
  await ctx.close();
  console.log(`readme-assets: ${name}`);
}

for (const l of ['en', 'ru', 'kk']) {
  await shot(`home-${l}-1440.png`, `/${l}/`, { width: 1440, height: 900 });
  await shot(`home-${l}-390.png`, `/${l}/`, { width: 390, height: 844, mobile: true });
}

await shot('projects-hover-1440.png', '/en/', {
  width: 1440,
  height: 900,
  motion: true,
  before: async (page) => {
    await page.locator('#projects').scrollIntoViewIfNeeded();
    await page.evaluate(() => document.querySelector('#projects')?.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(1200);
    const row = page.locator('.prow').nth(1);
    const box = await row.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.45, box.y + box.height / 2, { steps: 8 });
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2, { steps: 8 });
    }
    await page.waitForTimeout(1200);
  }
});

for (const [name, on] of [['kbtu-theme-off-1440.png', false], ['kbtu-theme-on-1440.png', true]]) {
  await shot(name, '/en/', {
    width: 1440,
    height: 900,
    motion: true,
    before: async (page) => {
      const target = on ? '#education' : '#about';
      await page.evaluate((t) => document.querySelector(t)?.scrollIntoView({ block: 'start' }), target);
      await page.waitForTimeout(2000);
      if (on) await page.waitForFunction(() => document.documentElement.dataset.themeAccent === 'kbtu', null, { timeout: 5000 });
      await page.waitForTimeout(1200);
    }
  });
}

// Banner: rendered from a small HTML page in the site's design with the 1440 screenshot inside a browser frame.
const font = (f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'public/fonts', f)).toString('base64')}) format("woff2")`;
const shotData = fs.readFileSync(path.join(out, 'home-en-1440.png')).toString('base64');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:P;font-weight:400;src:${font('poppins-latin-400-normal.woff2')}}
@font-face{font-family:P;font-weight:600;src:${font('poppins-latin-600-normal.woff2')}}
@font-face{font-family:P;font-weight:700;src:${font('poppins-latin-700-normal.woff2')}}
*{box-sizing:border-box;margin:0}
body{width:1280px;height:640px;background:#151312;color:#fff;font-family:P,sans-serif;overflow:hidden;position:relative}
.glow{position:absolute;inset:auto -120px -260px auto;width:720px;height:720px;border-radius:50%;background:radial-gradient(circle,rgba(63,193,201,.28),rgba(63,193,201,0) 65%)}
.left{position:absolute;left:64px;top:70px;width:520px}
.pill{display:inline-block;padding:6px 14px;border-radius:999px;background:#E1EEED;color:#136E74;font-weight:600;font-size:15px}
h1{margin-top:26px;font-size:84px;line-height:.98;font-weight:700;text-transform:uppercase;letter-spacing:-.01em}
h1 span{display:block;color:#666468}
.name{margin-top:28px;font-size:30px;font-weight:600}
.meta{margin-top:8px;font-size:18px;color:#998f8f}
.url{margin-top:30px;display:inline-flex;gap:10px;align-items:center;padding:12px 20px;border-radius:16px;background:#3FC1C9;color:#151312;font-weight:600;font-size:20px}
.langs{margin-top:18px;font-size:15px;color:#998f8f;letter-spacing:.08em}
.frame{position:absolute;left:620px;top:92px;width:760px;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 30px 80px rgba(0,0,0,.55)}
.bar{height:38px;background:#ece9e6;display:flex;align-items:center;gap:8px;padding:0 14px}
.dot{width:12px;height:12px;border-radius:50%;background:#c9c3bf}
.addr{margin-left:14px;flex:0 0 420px;height:24px;border-radius:8px;background:#fff;font-size:13px;color:#151312;display:flex;align-items:center;padding:0 10px;gap:6px}
.frame img{display:block;width:760px}
</style></head><body><div class="glow"></div>
<div class="left">
  <div class="pill">aka Kirishima · KBTU · TSIS #01</div>
  <h1>Sleep?<span>Not found (404)</span></h1>
  <div class="name">Yernazar Altynbekov</div>
  <div class="meta">Information Systems student at KBTU, Almaty</div>
  <div class="url">yernazar.freedev.app</div>
  <div class="langs">EN · RU · KZ</div>
</div>
<div class="frame"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span>
<span class="addr">&#128274; https://yernazar.freedev.app/en/</span></div>
<img src="data:image/png;base64,${shotData}" alt=""></div>
</body></html>`;
const ctx = await browser.newContext({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(out, 'banner.png') });
console.log('readme-assets: banner.png');
await browser.close();
