// Render PDF pages to PNG contact sheets so the generated PDFs can be checked by eye.
//   node scripts/pdf-preview.mjs <file.pdf> <outDir> [pagesPerSheet=6]
// Uses pdf.js inside Playwright Chromium; also prints the fonts used per document.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = fileURLToPath(new URL('..', import.meta.url));
const [pdfPath, outDir, perArg] = process.argv.slice(2);
const per = Number(perArg ?? 6);
fs.mkdirSync(outDir, { recursive: true });
const lib = pathToFileURL(path.join(root, 'node_modules/pdfjs-dist/build/pdf.min.mjs')).href;
const worker = pathToFileURL(path.join(root, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs')).href;
const html = path.join(outDir, '_viewer.html');
fs.writeFileSync(html, `<!doctype html><html><body style="margin:0;background:#888"><div id="g" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:10px;width:1500px"></div>
<script type="module">
import * as pdfjs from '${lib}';
pdfjs.GlobalWorkerOptions.workerSrc = '${worker}';
window.load = async (b64, from, to) => {
  const data = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const doc = await pdfjs.getDocument({ data }).promise;
  const g = document.getElementById('g'); g.innerHTML = '';
  for (let i = from; i <= Math.min(to, doc.numPages); i++) {
    const p = await doc.getPage(i); const vp = p.getViewport({ scale: 0.8 });
    const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.style.width = '100%';
    await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; g.appendChild(c);
  }
  return doc.numPages;
};
window.ready = true;
</script></body></html>`);
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1520, height: 1000 } });
await page.goto(pathToFileURL(html).href);
await page.waitForFunction(() => window.ready);
const b64 = fs.readFileSync(pdfPath).toString('base64');
let total = await page.evaluate(([b, f, t]) => window.load(b, f, t), [b64, 1, per]);
for (let s = 1; s <= total; s += per) {
  if (s > 1) await page.evaluate(([b, f, t]) => window.load(b, f, t), [b64, s, s + per - 1]);
  const file = path.join(outDir, `${path.basename(pdfPath, '.pdf')}-p${String(s).padStart(3, '0')}.png`);
  await page.locator('#g').screenshot({ path: file });
}
console.log(`pdf-preview: ${total} pages -> ${outDir}`);
await browser.close();
fs.rmSync(html);
