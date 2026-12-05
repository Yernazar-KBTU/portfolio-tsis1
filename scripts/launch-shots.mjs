// T8 launch evidence: screenshots of the deployed site (desktop 1440 and phone 390, EN/RU/KZ) in a browser frame.
//   node scripts/launch-shots.mjs [baseUrl]      (default https://yernazar.freedev.app)
// Headless Chromium has no browser UI, so the frame (address bar with padlock and URL) is drawn by this script
// around the real screenshot. The padlock is only drawn when the page answered over HTTPS with a certificate
// Chromium accepted in the same session; the certificate details are written to docs/report/launch/launch.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));
const base = (process.argv[2] ?? 'https://yernazar.freedev.app').replace(/\/$/, '');
const out = path.join(root, 'docs/report/launch');
const rawDir = path.join(out, 'raw');
fs.mkdirSync(rawDir, { recursive: true });

const browser = await chromium.launch();
const profiles = {
  desktop: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } }
};
const results = [];

for (const [kind, profile] of Object.entries(profiles)) {
  const ctx = await browser.newContext({ ...profile, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  // First visit passes the host's one-time JavaScript cookie check (InfinityFree), then each page is loaded clean.
  await page.goto(`${base}/en/`, { waitUntil: 'networkidle' });
  for (const l of ['en', 'ru', 'kk']) {
    const url = `${base}/${l}/`;
    const res = await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const sec = await res.securityDetails();
    const finalUrl = page.url();
    const ok = res.status() === 200 && finalUrl === url && finalUrl.startsWith('https://') && !!sec;
    const raw = path.join(rawDir, `live-${l}-${kind}.png`);
    await page.screenshot({ path: raw });
    results.push({
      locale: l, kind, url: finalUrl, status: res.status(), title: await page.title(), lang: await page.getAttribute('html', 'lang'),
      tls: sec ? { protocol: sec.protocol, issuer: sec.issuer, subject: sec.subjectName, validFrom: new Date(sec.validFrom * 1000).toISOString(), validTo: new Date(sec.validTo * 1000).toISOString() } : null,
      https: ok, viewport: profile.viewport, raw: path.relative(out, raw)
    });
    console.log(`launch-shots: ${l} ${kind} ${res.status()} ${finalUrl} ${sec ? sec.protocol : 'no TLS'}`);
  }
  await ctx.close();
}

// ---------- frames ----------
const font = (f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'public/fonts', f)).toString('base64')}) format("woff2")`;
const lock = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1F8A91" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
const warn = `<span style="color:#b3261e;font-weight:600">Not secure</span>`;
const css = `@font-face{font-family:P;font-weight:400;src:${font('poppins-latin-400-normal.woff2')}}
@font-face{font-family:P;font-weight:600;src:${font('poppins-latin-600-normal.woff2')}}
*{box-sizing:border-box;margin:0}body{background:#151312;font-family:P,sans-serif;display:inline-block;padding:28px}
.win{border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 24px 60px rgba(0,0,0,.5)}
.bar{display:flex;align-items:center;gap:8px;background:#ece9e6;padding:0 14px}
.dot{width:12px;height:12px;border-radius:50%;background:#c9c3bf}
.addr{display:flex;align-items:center;gap:8px;background:#fff;border-radius:999px;color:#151312;padding:0 14px}
.host{font-weight:600}.path{color:#5e5757}
img{display:block}`;

for (const r of results) {
  const u = new URL(r.url);
  const img = fs.readFileSync(path.join(out, r.raw)).toString('base64');
  const desktop = r.kind === 'desktop';
  const w = r.viewport.width;
  const addr = `${r.https ? lock : warn}<span><span class="path">https://</span><span class="host">${u.host}</span><span class="path">${u.pathname}</span></span>`;
  const bar = desktop
    ? `<div class="bar" style="height:44px"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="addr" style="margin-left:18px;height:28px;width:620px;font-size:14px">${addr}</span></div>`
    : `<div class="bar" style="height:56px;justify-content:center"><span class="addr" style="height:36px;width:${w - 24}px;font-size:14px">${addr}</span></div>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="win" style="width:${w}px;${desktop ? '' : 'border-radius:28px'}">${bar}<img src="data:image/png;base64,${img}" width="${w}" height="${r.viewport.height}" alt=""></div></body></html>`;
  const ctx = await browser.newContext({ viewport: { width: w + 56, height: 400 }, deviceScaleFactor: desktop ? 1 : 2 });
  const page = await ctx.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const file = `live-${r.locale}-${r.kind}.png`;
  await page.locator('body').screenshot({ path: path.join(out, file) });
  r.framed = file;
  await ctx.close();
}
await browser.close();

const record = { base, takenAt: new Date().toISOString(), note: 'Frame drawn by scripts/launch-shots.mjs; the page image inside is a real screenshot of the live URL (unframed copy in raw/).', shots: results };
fs.writeFileSync(path.join(out, 'launch.json'), JSON.stringify(record, null, 2) + '\n');
const bad = results.filter((r) => !r.https);
console.log(`launch-shots: ${results.length} screenshots, ${bad.length} not verified as HTTPS 200`);
process.exit(bad.length ? 1 : 0);
