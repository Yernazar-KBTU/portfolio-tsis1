// Draw the report's UML diagrams as plain SVG (+ 2x PNG previews) in Playwright Chromium.
// Style: scripts/diagram-style.js (one visual system for every figure). Drawing: scripts/uml-draw.js; every label is
// measured, boxes are sized from the text, connectors are orthogonal. The run fails if a label overlaps a line, a box
// or another label, leaves its box, if two connectors cross or if a figure is wider than the design width.
//   node scripts/render-diagrams.mjs
// Output: docs/report/uml/<name>.svg and docs/report/wireframes/wireframes.svg (embedded in the report) and
// docs/report/uml/out/<name>.png (previews).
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
  deployment: 'deployment',
  '../wireframes/wireframes': 'wireframes'
};

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2 });
await page.setContent('<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#fff}</style></head><body><div id="c" style="display:inline-block"></div></body></html>');
await page.addScriptTag({ path: path.join(root, 'scripts/diagram-style.js') });
await page.addScriptTag({ path: path.join(root, 'scripts/uml-draw.js') });
let failed = 0;
for (const [name, fn] of Object.entries(diagrams)) {
  const { svg, errs } = await page.evaluate((f) => {
    const d = window.UML[f]();
    return { svg: d.svg, errs: window.UML.check(d.geo) };
  }, fn);
  fs.writeFileSync(path.join(dir, `${name}.svg`), `${svg}\n`);
  await page.evaluate((s) => (document.getElementById('c').innerHTML = s), svg);
  await page.locator('#c svg').screenshot({ path: path.join(out, `${path.basename(name)}.png`) });
  if (errs.length) { failed += errs.length; console.error(`render-diagrams: ${name}: ${errs.length} overlap(s)\n  ${errs.join('\n  ')}`); }
  else console.log(`render-diagrams: ${name}.svg + out/${path.basename(name)}.png, no overlaps`);
}
await browser.close();
if (failed) process.exit(1);
