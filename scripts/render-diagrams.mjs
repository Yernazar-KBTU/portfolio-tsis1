// Render docs/report/uml/*.mmd to SVG (+ 2x PNG) in the site's identity.
// Mermaid runs locally in Playwright Chromium (no online renderer). Poppins is embedded in each SVG
// so the labels keep the widths they were measured with.
//   node scripts/render-diagrams.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = path.join(root, 'docs/report/uml');
const out = path.join(dir, 'out');
fs.mkdirSync(out, { recursive: true });

const font = (w) =>
  fs.readFileSync(path.join(root, `node_modules/@fontsource/poppins/files/poppins-latin-${w}-normal.woff2`)).toString('base64');
const fontCss = [400, 600, 700]
  .map((w) => `@font-face{font-family:"Poppins";font-weight:${w};src:url(data:font/woff2;base64,${font(w)}) format("woff2")}`)
  .join('');

const theme = JSON.parse(fs.readFileSync(path.join(dir, 'theme.json'), 'utf8'));
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.mmd'));

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2 });
await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${fontCss} body{margin:0;background:#fff;font-family:Poppins,sans-serif}</style></head><body><div id="c"></div></body></html>`);
await page.addScriptTag({ path: path.join(root, 'node_modules/mermaid/dist/mermaid.min.js') });
await page.evaluate(async () => document.fonts.load('16px Poppins'));
await page.evaluate((cfg) => window.mermaid.initialize({ startOnLoad: false, ...cfg }), theme);

for (const f of files) {
  const name = f.replace(/\.mmd$/, '');
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  const svg = await page.evaluate(async ({ id, src }) => (await window.mermaid.render(id, src)).svg, { id: `d-${name}`, src });
  const withFont = svg.replace(/<style>/, `<style>${fontCss}`);
  fs.writeFileSync(path.join(out, `${name}.svg`), withFont);
  await page.evaluate((s) => (document.getElementById('c').innerHTML = s), withFont);
  const el = page.locator('#c svg');
  await page.evaluate(() => {
    const s = document.querySelector('#c svg');
    s.style.maxWidth = 'none';
    s.style.background = '#ffffff';
  });
  await el.screenshot({ path: path.join(out, `${name}.png`) });
  console.log(`render-diagrams: ${name}.svg + ${name}.png`);
}
await browser.close();
