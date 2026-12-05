// Draw the report's UML diagrams as plain SVG (+ 2x PNG previews) in Playwright Chromium.
// The drawing code is scripts/uml-draw.js: text is measured in Times New Roman, every box is sized from its text,
// connectors are orthogonal. The run fails if any label overlaps a line, a box or another label.
//   node scripts/render-diagrams.mjs
// Output: docs/report/uml/<name>.svg (embedded in the report) and docs/report/uml/out/<name>.png (previews).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = path.join(root, 'docs/report/uml');
const out = path.join(dir, 'out');
fs.mkdirSync(out, { recursive: true });

const diagrams = {
  sitemap: 'sitemap',
  'seq-language-switch': 'seqLanguage',
  'seq-contact': 'seqContact',
  'components-structure': 'componentsStructure',
  'components-data': 'componentsData',
  deployment: 'deployment'
};

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2 });
await page.setContent('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#fff}</style></head><body><div id="c" style="display:inline-block"></div></body></html>');
await page.addScriptTag({ path: path.join(root, 'scripts/uml-draw.js') });
let failed = 0;
for (const [name, fn] of Object.entries(diagrams)) {
  const { svg, errs } = await page.evaluate((f) => {
    const d = window.UML[f]();
    return { svg: d.svg, errs: window.UML.check(d.geo) };
  }, fn);
  fs.writeFileSync(path.join(dir, `${name}.svg`), `${svg}\n`);
  await page.evaluate((s) => (document.getElementById('c').innerHTML = s), svg);
  await page.locator('#c svg').screenshot({ path: path.join(out, `${name}.png`) });
  if (errs.length) { failed += errs.length; console.error(`render-diagrams: ${name}: ${errs.length} overlap(s)\n  ${errs.join('\n  ')}`); }
  else console.log(`render-diagrams: ${name}.svg + out/${name}.png, no overlaps`);
}
await browser.close();
if (failed) process.exit(1);
