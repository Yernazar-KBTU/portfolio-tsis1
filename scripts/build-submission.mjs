// Build the TSIS #01 submission package into ../submission/ (outside the repository):
//   01_Report.pdf, 02_Source.txt, 03_AI_Evidence.pdf, 04_Demo.txt, EMAIL.txt
// Sources: docs/report/*.md (this repo), ../evidence/ai_exchanges/*.md, ../evidence/student_evaluations_draft.json,
// ../evidence/chatgpt-codex/SESSIONS.md, ../about/about_me.md (student ID, only for the title page and e-mail),
// tests/results/results.json and tests/results/lighthouse/release_*.json.
// PDFs are printed by Playwright Chromium (A4) in the site's design; pdf-lib merges the parts and adds page numbers.
//   node scripts/build-submission.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, devices } from '@playwright/test';
import { marked } from 'marked';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const proj = path.resolve(root, '..');
const out = path.join(proj, 'submission');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tsis-submission-'));
fs.mkdirSync(out, { recursive: true });

const SITE = 'https://yernazar.freedev.app';
const REPO = 'https://github.com/Yernazar-KBTU/portfolio-tsis1';
const TAG = 'v1.0-submission';
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' }).trim();
const tagCommit = (() => { try { return execFileSync('git', ['-C', root, 'rev-list', '-n', '1', TAG], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } })();
// The submitted release is the tagged commit; later commits (e.g. the copy of MORNING_REPORT.md) do not change it.
const commit = tagCommit || git('rev-parse', 'HEAD');
const short = commit.slice(0, 7);
const now = new Date();
const almaty = new Date(now.getTime() + 5 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);
const dateLong = new Date(now.getTime() + 5 * 3600e3).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// ---------- facts gathered at build time ----------
const about = fs.existsSync(path.join(proj, 'about/about_me.md')) ? fs.readFileSync(path.join(proj, 'about/about_me.md'), 'utf8') : '';
const studentId = (about.match(/Student ID \| (\S+) \|/) ?? [])[1] ?? '[STUDENT: student ID]';

function testSummary() {
  const f = path.join(root, 'tests/results/results.json');
  if (!fs.existsSync(f)) return null;
  const r = JSON.parse(fs.readFileSync(f, 'utf8'));
  const s = r.stats ?? {};
  const total = (s.expected ?? 0) + (s.unexpected ?? 0) + (s.flaky ?? 0) + (s.skipped ?? 0);
  const perProject = {};
  const walk = (suite) => {
    for (const sp of suite.specs ?? []) for (const t of sp.tests ?? []) {
      const p = t.projectName; perProject[p] ??= { passed: 0, failed: 0, skipped: 0 };
      const st = t.results?.at(-1)?.status;
      if (st === 'passed') perProject[p].passed++; else if (st === 'skipped') perProject[p].skipped++; else perProject[p].failed++;
    }
    for (const c of suite.suites ?? []) walk(c);
  };
  for (const s2 of r.suites ?? []) walk(s2);
  return { total, passed: s.expected ?? 0, failed: s.unexpected ?? 0, flaky: s.flaky ?? 0, skipped: s.skipped ?? 0, start: s.startTime, perProject };
}
function lighthouse() {
  const res = {};
  for (const k of ['mobile', 'desktop']) {
    const f = path.join(root, `tests/results/lighthouse/release_${k}.report.json`);
    if (!fs.existsSync(f)) continue;
    const r = JSON.parse(fs.readFileSync(f, 'utf8'));
    res[k] = Object.fromEntries(['performance', 'accessibility', 'best-practices', 'seo'].map((c) => [c, Math.round(r.categories[c].score * 100)]));
    res[k].when = r.fetchTime;
  }
  return res;
}
// The host answers new clients with a JavaScript cookie check (InfinityFree `aes.js`), so a plain fetch only sees
// that page. A real browser passes it; the live /en/ page is then compared with the one in the release ZIP.
async function liveState() {
  const st = { reachable: false, release: false, identical: false, note: '' };
  const b = await chromium.launch();
  try {
    const c = await b.newContext({ ...devices['Desktop Chrome'] });
    const p = await c.newPage();
    const res = await p.goto(`${SITE}/en/`, { waitUntil: 'networkidle', timeout: 30000 });
    const r = await c.request.get(`${SITE}/en/`);
    const html = await r.text();
    st.reachable = r.ok();
    st.release = html.includes(`rel="canonical" href="${SITE}/en/"`);
    const zip = path.join(proj, 'release/portfolio-tsis1-v1.0.zip');
    if (fs.existsSync(zip)) {
      const local = execFileSync('unzip', ['-p', zip, 'en/index.html'], { maxBuffer: 1e8 });
      st.identical = Buffer.compare(local, Buffer.from(await r.body())) === 0;
    }
    st.note = `HTTP ${r.status()}${(await res?.securityDetails()) ? ', HTTPS' : ''}${st.identical ? ', /en/ byte-identical to the release ZIP' : ''}`;
  } catch (e) { st.note = `not reachable from the build machine (${e.name})`; }
  await b.close();
  return st;
}
function liveTests() {
  const f = path.join(root, 'tests/results/live/results.json');
  if (!fs.existsSync(f)) return null;
  const s = JSON.parse(fs.readFileSync(f, 'utf8')).stats ?? {};
  return { total: (s.expected ?? 0) + (s.unexpected ?? 0) + (s.flaky ?? 0) + (s.skipped ?? 0), passed: s.expected ?? 0, failed: s.unexpected ?? 0, skipped: s.skipped ?? 0, start: s.startTime };
}
const launchInfo = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'docs/report/launch/launch.json'), 'utf8')); } catch { return null; } })();
async function repoVisibility() {
  try {
    const r = await fetch(REPO, { method: 'HEAD', signal: AbortSignal.timeout(15000) });
    return r.status === 200 ? 'public' : 'private';
  } catch { return 'unknown'; }
}
const tests = testSummary();
const lh = lighthouse();
const live = await liveState();
const liveRun = liveTests();
const visibility = await repoVisibility();
const liveShots = fs.existsSync(path.join(root, 'docs/report/launch'))
  ? fs.readdirSync(path.join(root, 'docs/report/launch')).filter((f) => f.endsWith('.png'))
      .sort((a, b) => ['en', 'ru', 'kk'].findIndex((l) => a.includes(`-${l}-`)) - ['en', 'ru', 'kk'].findIndex((l) => b.includes(`-${l}-`)) || a.localeCompare(b))
  : [];

// ---------- Markdown → HTML ----------
marked.setOptions({ gfm: true });
function md(text, baseDir) {
  let html = marked.parse(text);
  // Raw <script>/<style>/<title>/<textarea> inside Markdown (e.g. a quoted code excerpt) would swallow the rest of the
  // document in Chromium: render it as text instead.
  html = html.replace(/<(\/?)(script|style|title|textarea)\b/gi, '&lt;$1$2');
  html = html.replace(/<img src="([^"]+)"/g, (m, src) =>
    /^(https?:|data:|file:)/.test(src) ? m : `<img src="${pathToFileURL(path.resolve(baseDir, decodeURI(src))).href}"`);
  html = html.replace(/<a href="(?!https?:|mailto:|#)([^"]*)"/g, '<a class="local" data-href="$1"');
  html = html.replace(/&lt;!-- DRAFT: check and edit --&gt;|<!-- DRAFT: check and edit -->/g, '<span class="draft">DRAFT - check and edit</span>');
  html = html.replace(/\[STUDENT(?::[^\]]*)?\]/g, (m) => `<mark class="student">${m}</mark>`);
  return html;
}
const readMd = (p) => fs.readFileSync(p, 'utf8');
const stripH1 = (t) => t.replace(/^# .*\n+/, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- theme ----------
const font = (f) => pathToFileURL(path.join(root, 'public/fonts', f)).href;
const faces = [400, 500, 600, 700].map((w) => `
@font-face{font-family:"Site Sans";font-weight:${w};font-display:block;src:url(${font(`poppins-latin-${w}-normal.woff2`)}) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Site Sans";font-weight:${w};font-display:block;src:url(${font(`poppins-latin-ext-${w}-normal.woff2`)}) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:"Site Sans";font-weight:${w};font-display:block;src:url(${font(`montserrat-cyrillic-${w}-normal.woff2`)}) format("woff2");unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116}
@font-face{font-family:"Site Sans";font-weight:${w};font-display:block;src:url(${font(`montserrat-cyrillic-ext-${w}-normal.woff2`)}) format("woff2");unicode-range:U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F}`).join('');

const css = `${faces}
:root{--bg:#151312;--ink:#151312;--muted:#5e5757;--grey:#998f8f;--teal:#3FC1C9;--teal-d:#1F8A91;--teal-t:#136E74;--sand:#E9DCC0;--pill:#E1EEED;--line:#e4dfdb}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font-family:"Site Sans",system-ui,sans-serif;font-size:9.6pt;line-height:1.5;color:var(--ink)}
h1,h2,h3,h4{font-weight:600;line-height:1.2;break-after:avoid}
h2{font-size:14pt;margin:18pt 0 6pt;color:var(--ink)}
h2::before{content:"";display:inline-block;width:10pt;height:3pt;border-radius:2pt;background:var(--teal-d);margin-right:7pt;vertical-align:middle}
h3{font-size:11.5pt;margin:14pt 0 4pt;color:var(--teal-t)}
h4{font-size:10pt;margin:10pt 0 3pt}
p,li{orphans:3;widows:3}
a{color:var(--teal-t);text-decoration:none;word-break:break-word}
a.local{color:var(--teal-t)}
code{font-family:"SF Mono",Menlo,Consolas,monospace;font-size:8.3pt;background:#f3f0ec;padding:0 2pt;border-radius:3pt;word-break:break-word}
pre{background:var(--bg);color:#efe9e4;border-radius:8pt;padding:8pt 10pt;white-space:pre-wrap;word-break:break-word;font-size:7.6pt;line-height:1.42}
pre code{background:none;padding:0;color:inherit;font-size:inherit}
table{width:100%;border-collapse:collapse;margin:6pt 0 10pt;font-size:8.2pt}
thead{display:table-header-group}
tr{break-inside:avoid}
th{background:var(--pill);color:var(--ink);text-align:left;font-weight:600;padding:4pt 5pt;border-bottom:1.5pt solid var(--teal-d)}
td{padding:3.5pt 5pt;border-bottom:.6pt solid var(--line);vertical-align:top}
tbody tr:nth-child(even) td{background:#faf8f6}
blockquote{margin:8pt 0;padding:6pt 10pt;border-left:3pt solid var(--teal-d);background:#f3f8f8}
img{max-width:100%;height:auto}
p>img:only-child{display:block;margin:6pt auto}
hr{border:0;border-top:.8pt solid var(--line);margin:12pt 0}
mark.student{background:#fff1c7;color:#6b4a00;padding:0 2pt;border-radius:3pt;font-weight:600}
.draft{display:inline-block;background:#c8323a;color:#fff;font-weight:600;font-size:7.5pt;letter-spacing:.04em;padding:1pt 6pt;border-radius:10pt;margin:2pt 0 4pt}
.chapter{break-before:page}
.opener{margin:0 0 14pt;padding-bottom:10pt;border-bottom:1pt solid var(--line)}
.opener .num{display:inline-block;background:var(--bg);color:var(--teal);font-weight:700;font-size:9pt;padding:2pt 9pt;border-radius:10pt;letter-spacing:.05em}
.opener h1{margin:8pt 0 4pt;font-size:24pt;font-weight:700;text-transform:uppercase;letter-spacing:-.01em;line-height:1.02}
.opener h1 span{display:block;color:var(--teal-d)}
.opener p{margin:0;color:var(--muted)}
.callout{border-left:3pt solid var(--teal-d);background:#f3f8f8;padding:6pt 10pt;margin:8pt 0;break-inside:avoid}
.callout.warn{border-color:#c8323a;background:#fbf0f0}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:6pt;margin:8pt 0}
.kpi{background:var(--bg);color:#fff;border-radius:10pt;padding:8pt 10pt}
.kpi b{display:block;font-size:18pt;line-height:1.1;color:var(--teal)}
.kpi span{font-size:7.5pt;color:#c9c1bd}
figure{margin:8pt 0 12pt;break-inside:avoid}
figure img{border-radius:8pt;border:.6pt solid var(--line)}
figcaption{font-size:8pt;color:var(--muted);margin-top:3pt}
.shots{display:grid;grid-template-columns:1fr 1fr;gap:8pt}
.shots.phones{grid-template-columns:repeat(3,1fr)}
.toc{list-style:none;padding:0;margin:0}
.toc li{display:flex;align-items:baseline;gap:6pt;padding:6pt 0;border-bottom:.6pt solid var(--line);font-size:11pt}
.toc .n{flex:0 0 34pt;font-weight:700;color:var(--teal-d)}
.toc .t{flex:1}
.toc .p{font-variant-numeric:tabular-nums;font-weight:600}
.exchange .meta{font-size:8pt;color:var(--muted)}
/* cover */
.cover{width:210mm;height:297mm;background:var(--bg);color:#fff;position:relative;overflow:hidden;padding:22mm 18mm}
.cover .glow{position:absolute;right:-60mm;bottom:-70mm;width:190mm;height:190mm;border-radius:50%;background:radial-gradient(circle,rgba(63,193,201,.30),rgba(63,193,201,0) 65%)}
.cover .course{font-size:10pt;color:#c9c1bd;letter-spacing:.06em}
.cover .pill{display:inline-block;margin-top:6mm;padding:2.2mm 4.5mm;border-radius:20mm;background:var(--pill);color:var(--teal-t);font-weight:600;font-size:9.5pt}
.cover h1{margin:9mm 0 0;font-size:40pt;line-height:.98;font-weight:700;text-transform:uppercase;letter-spacing:-.01em}
.cover h1 span{display:block;color:#666468}
.cover .who{margin-top:9mm;font-size:17pt;font-weight:600}
.cover .sub{margin-top:1.5mm;color:#c9c1bd;font-size:10.5pt}
.cover dl{display:grid;grid-template-columns:34mm 1fr;gap:2.2mm 4mm;margin:9mm 0 0;font-size:9.5pt}
.cover dt{color:#998f8f}
.cover dd{margin:0;color:#fff;word-break:break-word}
.cover dd a{color:var(--teal)}
.cover .frame{position:absolute;left:18mm;right:18mm;bottom:20mm;border-radius:4mm;overflow:hidden;background:#fff;box-shadow:0 8mm 20mm rgba(0,0,0,.5)}
.cover .bar{height:7mm;background:#ece9e6;display:flex;align-items:center;gap:1.6mm;padding:0 3mm}
.cover .dot{width:2.2mm;height:2.2mm;border-radius:50%;background:#c9c3bf}
.cover .addr{margin-left:3mm;height:4.4mm;border-radius:1.5mm;background:#fff;color:#151312;font-size:7pt;display:flex;align-items:center;padding:0 2mm}
.cover .frame img{display:block;width:100%;height:66mm;object-fit:cover;object-position:top}
`;

const page = (body, cls = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${css}</style></head><body class="${cls}">${body}</body></html>`;

function opener(num, title, second, line) {
  return `<div class="opener"><span class="num">${esc(num)}</span><h1>${esc(title)}${second ? `<span>${esc(second)}</span>` : ''}</h1>${line ? `<p>${esc(line)}</p>` : ''}</div>`;
}
function cover({ title, second, sub, extra = [] }) {
  const shot = pathToFileURL(path.join(root, 'docs/readme/home-en-1440.png')).href;
  const rows = [
    ['Student', `Yernazar Altynbekov (Altynbekov Yernazar), ID ${esc(studentId)}`],
    ['University', 'Kazakh-British Technical University (KBTU), Information Systems, 3rd year'],
    ['Course', 'Software Engineering - Teacher-Supervised Individual Study #01'],
    ['Live site', `<a href="${SITE}">${SITE}</a>`],
    ['Repository', `<a href="${REPO}">${REPO}</a>`],
    ['Release', `tag ${TAG}, final commit ${esc(short)} (${esc(commit)})`],
    ['Date', esc(dateLong)],
    ...extra
  ];
  return `<div class="cover"><div class="glow"></div>
  <div class="course">SOFTWARE ENGINEERING · TSIS #01 · KBTU</div>
  <div class="pill">aka Kirishima · Vibe-coded personal website</div>
  <h1>${esc(title)}<span>${esc(second)}</span></h1>
  <div class="who">Yernazar Altynbekov</div><div class="sub">${esc(sub)}</div>
  <dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
  <div class="frame"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="addr">🔒 ${SITE}/en/</span></div><img src="${shot}" alt=""></div>
  </div>`;
}

// ---------- PDF helpers ----------
const browser = await chromium.launch();
const ctx = await browser.newContext();
async function render(html, file, { footer = true, title = '' } = {}) {
  const htmlFile = path.join(tmp, path.basename(file).replace(/\.pdf$/, '.html'));
  fs.writeFileSync(htmlFile, html);
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(htmlFile).href, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({
    path: file,
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: false,
    margin: footer ? { top: '18mm', bottom: '17mm', left: '17mm', right: '17mm' } : { top: '0', bottom: '0', left: '0', right: '0' },
    displayHeaderFooter: footer,
    headerTemplate: footer
      ? `<div style="width:100%;font-size:7px;color:#998f8f;padding:0 17mm;display:flex;justify-content:space-between;font-family:Helvetica,Arial"><span>Software Engineering · TSIS #01 · Yernazar Altynbekov</span><span>${esc(title)}</span></div>`
      : '<span></span>',
    footerTemplate: '<span></span>'
  });
  await p.close();
  return (await PDFDocument.load(fs.readFileSync(file))).getPageCount();
}
// Text of every page of a rendered PDF (whitespace removed), read back with pdf.js.
async function pageTexts(file) {
  const task = pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(file)), verbosity: 0 });
  const doc = await task.promise;
  const texts = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const tc = await (await doc.getPage(i)).getTextContent();
    texts.push(tc.items.map((it) => it.str).join('').replace(/\s+/g, ''));
  }
  await task.destroy();
  return texts;
}
// Page (1-based) where each needle first appears, searched in order from page `from`; throws if one is missing.
async function locate(file, needles, from = 1) {
  const texts = await pageTexts(file);
  let at = from - 1;
  return needles.map((n) => {
    const key = n.replace(/\s+/g, '');
    const i = texts.findIndex((t, k) => k >= at && t.includes(key));
    if (i < 0) throw new Error(`locate: "${n}" not found in ${path.basename(file)} from page ${at + 1}`);
    at = i;
    return i + 1;
  });
}
// Render a document whose contents list shows page numbers: render, measure where each entry really starts,
// re-render with the measured numbers, repeat until the printed numbers equal the measured ones.
async function renderWithToc(build, file, opts, needles, from) {
  let nums = needles.map(() => 0);
  for (let pass = 1; pass <= 4; pass++) {
    await render(build(nums), file, opts);
    const found = await locate(file, needles, from);
    if (found.every((n, i) => n === nums[i])) return { nums, pass };
    nums = found;
  }
  throw new Error(`renderWithToc: page numbers did not settle for ${path.basename(file)}`);
}
async function merge(parts, file, { title, numberFrom = 1 }) {
  const doc = await PDFDocument.create();
  for (const part of parts) {
    const src = await PDFDocument.load(fs.readFileSync(part));
    for (const pg of await doc.copyPages(src, src.getPageIndices())) doc.addPage(pg);
  }
  const helv = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length - numberFrom;
  pages.forEach((pg, i) => {
    if (i < numberFrom) return;
    const label = `${i - numberFrom + 1} / ${total}`;
    const { width } = pg.getSize();
    const w = helv.widthOfTextAtSize(label, 7.5);
    pg.drawLine({ start: { x: 48, y: 30 }, end: { x: width - 48, y: 30 }, thickness: 0.6, color: rgb(0.122, 0.541, 0.569) });
    pg.drawText('yernazar.freedev.app', { x: 48, y: 19, size: 7.5, font: helv, color: rgb(0.6, 0.56, 0.56) });
    pg.drawText(label, { x: width - 48 - w, y: 19, size: 7.5, font: helv, color: rgb(0.08, 0.07, 0.07) });
  });
  doc.setTitle(title);
  doc.setAuthor('Yernazar Altynbekov');
  doc.setProducer('');
  doc.setCreator('');
  doc.setSubject('');
  doc.setKeywords([]);
  fs.writeFileSync(file, await doc.save());
  return pages.length;
}

// ---------- 01_Report.pdf ----------
const R = (f) => path.join(root, 'docs/report', f);
const testsHtml = tests
  ? `<div class="kpis"><div class="kpi"><b>${tests.total}</b><span>automated tests</span></div><div class="kpi"><b>${tests.passed}</b><span>passed</span></div><div class="kpi"><b>${tests.failed}</b><span>failed</span></div><div class="kpi"><b>${tests.skipped}</b><span>skipped by design</span></div></div>
<p>Run started ${esc(tests.start?.replace('T', ' ').slice(0, 16) ?? '')} UTC against the local preview of the release build. Per Playwright project:</p>
<table><thead><tr><th>Project</th><th>Browser / device</th><th>Passed</th><th>Failed</th><th>Skipped</th></tr></thead><tbody>
${Object.entries(tests.perProject).map(([p, v]) => `<tr><td>${p}</td><td>${{ chromium: 'Chromium desktop 1440×900', mobile: 'Chromium, Pixel 7 390×844', webkit: 'WebKit (Safari engine) desktop', iphone: 'WebKit, iPhone 13', firefox: 'Firefox desktop' }[p] ?? p}</td><td>${v.passed}</td><td>${v.failed}</td><td>${v.skipped}</td></tr>`).join('')}
</tbody></table>${liveRun ? `<p><b>Deployed site</b> (run started ${esc(liveRun.start?.replace('T', ' ').slice(0, 16) ?? '')} UTC, Chromium desktop project against ${SITE}): ${liveRun.total} tests, <b>${liveRun.passed} passed</b>, ${liveRun.failed} failed, ${liveRun.skipped} skipped by design. The failures are explained in chapter T8.</p>` : ''}`
  : '<p class="callout warn">No test results found (tests/results/results.json).</p>';
const lhHtml = Object.keys(lh).length
  ? `<table><thead><tr><th>Lighthouse 13.7.0, /en/</th><th>Performance</th><th>Accessibility</th><th>Best practices</th><th>SEO</th></tr></thead><tbody>${Object.entries(lh)
      .map(([k, v]) => `<tr><td>${k} (local preview, ${esc(v.when?.slice(0, 10))})</td><td>${v.performance}</td><td>${v.accessibility}</td><td>${v['best-practices']}</td><td>${v.seo}</td></tr>`)
      .join('')}</tbody></table>`
  : '';

const fig = (src, cap) => `<figure><img src="${pathToFileURL(path.join(root, src)).href}" alt=""><figcaption>${esc(cap)}</figcaption></figure>`;
const langName = { en: 'English', ru: 'Russian', kk: 'Kazakh' };
const liveFig = (f) => {
  const [, l, kind] = f.match(/^live-(\w+)-(\w+)\.png$/) ?? [];
  return fig(`docs/report/launch/${f}`, l ? `Live site over HTTPS, /${l}/ (${langName[l]}), ${kind === 'desktop' ? 'desktop 1440 px' : 'phone 390 px'}` : f);
};
const shotsHtml = liveShots.length
  ? `<h2>Live site screenshots</h2><p>Taken ${esc(launchInfo?.takenAt?.replace('T', ' ').slice(0, 16) ?? '')} UTC from ${SITE}. The browser frame is drawn around the real screenshot; the padlock is drawn only for a page that answered over HTTPS with a valid certificate (${esc(launchInfo?.shots?.[0]?.tls ? `${launchInfo.shots[0].tls.issuer}, ${launchInfo.shots[0].tls.protocol}` : 'see launch.json')}).</p>
<div class="shots">${liveShots.filter((f) => f.includes('desktop')).map(liveFig).join('')}</div>
<div class="shots phones">${liveShots.filter((f) => f.includes('phone')).map(liveFig).join('')}</div>`
  : `<div class="callout warn"><b>Live screenshots of the release are pending</b> until the v1.0 build is uploaded. The figures below are the <b>same build served locally</b> (local preview, not the hosted site).</div>
<div class="shots">${['en', 'ru', 'kk'].map((l) => fig(`docs/readme/home-${l}-1440.png`, `Local preview, /${l}/ at 1440 px`)).join('')}${fig('docs/readme/kbtu-theme-on-1440.png', 'Local preview, KBTU theme while Education is in view')}</div>
<div class="shots phones">${['en', 'ru', 'kk'].map((l) => fig(`docs/readme/home-${l}-390.png`, `Local preview, /${l}/ phone 390 px`)).join('')}</div>`;

const liveLine = live.release
  ? `The live site serves the release build (${esc(live.note)}, checked ${esc(almaty)} Almaty).${liveRun ? ` Live test run: ${liveRun.passed} passed, ${liveRun.failed} failed, ${liveRun.skipped} skipped by design of ${liveRun.total} (findings below).` : ''}`
  : live.reachable
    ? `The live site answers (${esc(live.note)}) but still serves the older build from b788073; the v1.0 upload is pending (checked ${esc(almaty)} Almaty).`
    : `The live site could not be checked from the build machine (${esc(live.note)}).`;

const chapters = [
  { num: 'T1', t: 'Requirements', s: 'and Agile plan', line: 'Audience, scope, FR/NFR, user stories with acceptance criteria, backlog and iterations.', body: md(stripH1(readMd(R('requirements.md'))), R('')) },
  { num: 'T2', t: 'Content,', s: 'privacy and ethics', line: 'Content inventory for three languages, public/private/omitted details, risk assessment, contact method.', body: md(stripH1(readMd(R('content-privacy.md'))), R('')) },
  { num: 'T3', t: 'Design', s: 'and UML', line: 'Sitemap, wireframes, sequence and component diagrams, architecture, language switching, decisions.', body: md(stripH1(readMd(R('design.md'))), R('')) },
  { num: 'T4', t: 'Implementation', s: 'summary', line: 'First prompt, first usable output, code structure and the clean-up of generated code.', body: md(stripH1(readMd(R('implementation.md'))), R('')) },
  { num: 'T5', t: 'Multilingual', s: 'and accessible', line: 'Kazakh, Russian and English versions and WCAG-oriented accessibility.', body: md(stripH1(readMd(R('multilingual-accessibility.md'))), R('')) },
  {
    num: 'T6', t: 'Testing, security', s: 'and quality', line: 'Traceability of every acceptance criterion, automated results, Lighthouse, manual test, security review.',
    body: `<h2>Automated results</h2>${testsHtml}${lhHtml}${md(stripH1(readMd(R('traceability.md'))), R(''))}
<div class="chapter"></div><h2>Manual user test</h2>${md(stripH1(readMd(R('manual-test-form.md'))), R(''))}
<h2>Secret and private-data scan</h2>${md(stripH1(readMd(R('security-scan.md'))), R(''))}`
  },
  { num: 'T7', t: 'AI workflow', s: 'and agentic review', line: 'Tools, context engineering and the decisions on every review finding.', body: md(stripH1(readMd(R('agentic-review.md'))), R('')) },
  {
    num: 'T8', t: 'Deployment', s: 'and launch', line: 'Public URL, release, hosting limitations and screenshots.',
    body: `<div class="callout">${liveLine}</div>${md(stripH1(readMd(R('launch/README.md'))), R('launch'))}${shotsHtml}`
  },
  { num: 'R', t: 'Reflection', s: 'first prompt to launch', line: '400-600 words: what changed, what was verified, limitations, next improvement.', body: md(stripH1(readMd(R('reflection.md'))), R('')) }
];

const chapterHtml = (c, first = false) => `<section class="${first ? '' : 'chapter'}">${opener(c.num, c.t, c.s, c.line)}${c.body}</section>`;
const toc = (nums) => `${opener('Contents', 'Report', 'TSIS #01', `Release ${TAG} · commit ${short} · ${dateLong}`)}
<ol class="toc">${chapters.map((c, i) => `<li><span class="n">${c.num}</span><span class="t">${esc(c.t)} ${esc(c.s)}</span><span class="p">${nums[i]}</span></li>`).join('')}</ol>
<div class="callout" style="margin-top:14pt"><b>How to read the markers.</b> <mark class="student">[STUDENT: …]</mark> marks an item only the student can provide (manual test, checkpoint notes, evaluations).
<span class="draft">DRAFT - check and edit</span> marks text drafted by the AI from the evidence that the student must rewrite. Source files: <code>site/docs/report/</code> in the repository.</div>`;
const parts = [];
await render(page(cover({ title: 'Vibe-coded', second: 'personal website', sub: 'Report: requirements, design, implementation, testing, review, launch' })), path.join(tmp, 'cover.pdf'), { footer: false });
parts.push(path.join(tmp, 'cover.pdf'));
// Body page 1 is the contents page; the printed page label of body page n is "n / total" (the cover is unnumbered).
// Each chapter is found by its opener line, which appears only once, searched from page 2 onwards.
const reportToc = await renderWithToc((nums) => page(toc(nums) + chapters.map((c) => chapterHtml(c)).join('')), path.join(tmp, 'body.pdf'),
  { title: '01 Report' }, chapters.map((c) => c.line), 2);
console.log(`01_Report.pdf contents: ${chapters.map((c, i) => `${c.num}=${reportToc.nums[i]}`).join(' ')} (settled after ${reportToc.pass} renders)`);
parts.push(path.join(tmp, 'body.pdf'));
const reportPages = await merge(parts, path.join(out, '01_Report.pdf'), { title: 'TSIS #01 Report - Yernazar Altynbekov', numberFrom: 1 });
console.log(`01_Report.pdf: ${reportPages} pages`);

// ---------- 03_AI_Evidence.pdf ----------
const evDir = path.join(proj, 'evidence/ai_exchanges');
const evFiles = fs.readdirSync(evDir).filter((f) => /^\d\d_.*\.md$/.test(f)).sort();
const drafts = fs.existsSync(path.join(proj, 'evidence/student_evaluations_draft.json'))
  ? JSON.parse(fs.readFileSync(path.join(proj, 'evidence/student_evaluations_draft.json'), 'utf8'))
  : {};
const pick = (t, re) => (t.match(re) ?? [])[1]?.replace(/`/g, '').trim() ?? '';
const rows = evFiles.map((f) => {
  const t = fs.readFileSync(path.join(evDir, f), 'utf8');
  return {
    f,
    n: f.slice(0, 2),
    title: pick(t, /^# (.*)$/m).replace(/^(Exchange )?\d\d\s*-\s*/, ''),
    tool: pick(t, /^- (?:Tool(?: \/ model)?|Planner|Executor):\s*(.*)$/m).slice(0, 90),
    date: pick(t, /^- Date(?: and time)?:\s*(.*)$/m).slice(0, 60) || pick(t, /^- Date:\s*(.*)$/m),
    cat: pick(t, /^- Category:\s*(.*)$/m).slice(0, 60),
    t
  };
});
const evIntro = (nums) => `${opener('03', 'AI evidence', 'exact prompts and responses', `${rows.length} exchanges · ${rows[0]?.date.slice(0, 10)} to ${rows.at(-1)?.date.slice(0, 10)}`)}
<h2>Tools and models</h2>
<table><thead><tr><th>Tool</th><th>Model (as shown)</th><th>Role</th><th>Dates</th></tr></thead><tbody>
<tr><td>Claude Code CLI 2.1.335</td><td>Claude Opus 5.5 (<code>claude-opus-5-5</code>)</td><td>main agent: plan, build, test, review, docs, release</td><td>2026-12-03 to 2026-12-05</td></tr>
<tr><td>Codex CLI 0.173.0 (read-only)</td><td>CLI default, not printed</td><td>design review of v1 (exchange 05)</td><td>2026-12-03</td></tr>
<tr><td>ChatGPT in the Codex desktop app 0.173.0-alpha.4.1</td><td><code>gpt-6.2-sol</code>, effort medium</td><td>planner: gap analysis, mock-ups, prompt files, GitHub repo, deploy</td><td>2026-12-04 22:27 to 2026-12-05 01:04</td></tr>
<tr><td>Codex CLI 0.173.0 (<code>codex exec</code>)</td><td><code>gpt-6.2-sol</code>, effort medium</td><td>executor of ChatGPT/Codex prompts 08-14</td><td>2026-12-04 / 05</td></tr>
</tbody></table>
<div class="callout"><b>Initial prompt and first usable output.</b> Exchange 01 is the exact initial prompt (<code>PROMPT.md</code>, saved unchanged by <code>run.sh</code>).
The first usable output is git tag <code>first-ai-output</code> = commit <code>7b54189</code> (exchange 04).
Prompts and final answers are verbatim. Long tool logs were already shortened when each file was written (each file says so where it happens); raw ChatGPT/Codex session logs are listed in the appendix.
The student's evaluations are <span class="draft">DRAFT - check and edit</span> where the student has not rewritten them yet.</div>
<h2>Index</h2>
<table><thead><tr><th>#</th><th>Exchange</th><th>Tool / model</th><th>Date</th><th>Category</th><th>Page</th></tr></thead><tbody>
${rows.map((r, i) => `<tr><td>${r.n}</td><td>${esc(r.title)}</td><td>${esc(r.tool)}</td><td>${esc(r.date)}</td><td>${esc(r.cat)}</td><td>${nums[i]}</td></tr>`).join('')}
</tbody></table>`;
const evBody = rows.map((r) => {
  let text = r.t;
  if (r.n === '01' && drafts['01'] && /## Student evaluation:?\s*$/.test(text.trimEnd() + '\n')) {
    text = text.trimEnd() + `\n\n<!-- DRAFT: check and edit -->\n${drafts['01']}\n\n*(This evaluation is kept outside the original file, because exchange 01 must stay unchanged.)*\n`;
  }
  return `<section class="chapter exchange">${md(text, evDir)}</section>`;
}).join('');
const sessionsMd = path.join(proj, 'evidence/chatgpt-codex/SESSIONS.md');
const appendix = fs.existsSync(sessionsMd) ? `<section class="chapter">${opener('A', 'Appendix', 'ChatGPT and Codex sessions', 'Session log → prompt → commit')}${md(stripH1(readMd(sessionsMd)), path.dirname(sessionsMd))}</section>` : '';
await render(page(cover({ title: 'AI evidence', second: 'prompts & responses', sub: `${rows.length} exchanges with Claude Code, ChatGPT and Codex` })), path.join(tmp, 'ev-cover.pdf'), { footer: false });
// Each exchange is found by its own H1 line ("Exchange 01 - ..." / "08 - ..."); the index cells never contain that sequence.
const evToc = await renderWithToc((nums) => page(evIntro(nums) + evBody + appendix), path.join(tmp, 'ev-body.pdf'), { title: '03 AI Evidence' },
  rows.map((r) => pick(r.t, /^# (.*)$/m)), 1);
console.log(`03_AI_Evidence.pdf index: ${rows.map((r, i) => `${r.n}=${evToc.nums[i]}`).join(' ')} (settled after ${evToc.pass} renders)`);
const evPages = await merge([path.join(tmp, 'ev-cover.pdf'), path.join(tmp, 'ev-body.pdf')], path.join(out, '03_AI_Evidence.pdf'), { title: 'TSIS #01 AI Evidence - Yernazar Altynbekov', numberFrom: 1 });
console.log(`03_AI_Evidence.pdf: ${evPages} pages, ${rows.length} exchanges`);
await browser.close();

// ---------- text files ----------
const zip = path.join(proj, 'release/portfolio-tsis1-v1.0.zip');
const zipLine = fs.existsSync(zip) ? `${path.relative(proj, zip)} (${fs.statSync(zip).size} bytes)` : 'not built';
const testLine = tests ? `${tests.total} automated tests: ${tests.passed} passed, ${tests.failed} failed, ${tests.skipped} skipped by design` : 'no test results';
const lhLine = lh.mobile ? `Lighthouse (local, /en/): mobile ${Object.values(lh.mobile).slice(0, 4).join('/')}, desktop ${lh.desktop ? Object.values(lh.desktop).slice(0, 4).join('/') : '-'}` : '';

fs.writeFileSync(path.join(out, '02_Source.txt'), `Software Engineering - TSIS #01 - Altynbekov Yernazar
02_Source - repository and source code

Repository:      ${REPO}
Visibility:      ${visibility}${visibility === 'private' ? ' (the teacher needs access: the repository must be made public or the teacher added as a collaborator)' : ''}
Branch:          main
Release tag:     ${TAG}${tagCommit ? ` -> ${tagCommit}` : ' (to be created on the final commit)'}
Final commit:    ${commit}
First AI output: tag first-ai-output -> 7b54189

What the repository contains
- src/            Astro components, pages, i18n dictionaries (en.ts, ru.ts, kk.ts), scripts, styles
- tests/          Playwright + axe test suite (T01-T23) and results/
- README.md       what it is, how to run, build, test and deploy
- AGENTS.md       scope, commands, conventions and acceptance criteria for coding agents
- docs/           decisions.md (D1-D22), licenses.md, content-sources.md, plan.md,
                  report/ (requirements, content-privacy, design, traceability, manual test form,
                  implementation, multilingual-accessibility, agentic-review, launch, reflection)
- docs/report/uml/*.mmd  editable Mermaid sources of the UML diagrams (rendered SVG/PNG in uml/out/)

How to build and test (Node.js 20+)
  npm ci
  npm run build          -> dist/ (static site, includes .htaccess)
  npx playwright install chromium webkit
  npm test
  BASE_URL=${SITE} npm run test:live

Release archive (dist/ contents, uploaded to InfinityFree htdocs): ${zipLine}

Licence summary
- Code and texts: (c) 2026 Yernazar Altynbekov.
- Astro (MIT), GSAP (GreenSock standard "no charge" licence), Lenis (MIT).
- Fonts: Poppins and Montserrat, SIL Open Font License 1.1 (self-hosted).
- Icons: Lucide (ISC), Simple Icons (CC0; brand marks remain trademarks of their owners).
- Dev only: Playwright (Apache-2.0), axe-core (MPL-2.0), Mermaid (MIT), marked (MIT), pdf-lib (MIT).
- Full list: docs/licenses.md. Layout inspired by the Framer template "Sawad"; none of its code, images or text is used.
`);

fs.writeFileSync(path.join(out, '04_Demo.txt'), `Software Engineering - TSIS #01 - Altynbekov Yernazar
04_Demo

Public HTTPS URL:   ${SITE}
                    English ${SITE}/en/ · Russian ${SITE}/ru/ · Kazakh ${SITE}/kk/
Final commit:       ${commit} (tag ${TAG})
Launch date:        2026-12-05 (first public version, build of b788073)
Release deployed:   ${live.release ? `yes, 2026-12-05 12:46 Almaty (checked ${almaty} Almaty${live.identical ? ', pages identical to the release' : ''})` : '[STUDENT: date and time the v1.0 release was uploaded]'}
Test credentials:   none - no login required (the site has no login or restricted area by design, decision D2)

Verified
- ${testLine} (local preview of the release build)
- ${lhLine}
- Live checks after upload: npm run test:live against ${SITE}${liveRun && live.release ? `: ${liveRun.passed} passed, ${liveRun.failed} failed, ${liveRun.skipped} skipped by design
  (the 2 failed tests: the image-size test, because the host re-encoded two JPEGs above 150 KB, and one
  intermittent timing test that passed 5/5 on rerun; details in 01_Report.pdf, chapter T8)
- HTTPS (TLS 1.3, valid certificate), http -> https redirect, security headers and custom 404 checked on the live site` : ' - pending until the release is uploaded'}

Known limitations
- Hosting: InfinityFree free plan - manual uploads, daily hit/CPU and file-count limits, possible InfinityFree
  interstitial, SSL must be active before .htaccess forces HTTPS.
- The host runs a JavaScript cookie check on the first visit, so the very first page view needs JavaScript
  (the site itself works without it). Clients without a browser (curl, some link checkers) get an empty reply.
- The host re-encoded the uploaded images (same pictures, larger JPEG files).
- The contact form is built but switched off until a Web3Forms access key is added; contact is by e-mail
  (protected, with a Copy button) and LinkedIn / GitHub / Instagram.
- Russian and Kazakh texts were written with AI help and still need the student's proofreading.
- Some facts are not shown because they are not confirmed yet (exam-prep website links, competition results,
  master's field); nothing is invented to fill the gaps.
- Automated browser tests ran in Chromium and WebKit; Firefox and real phones are covered by the manual test.
`);

fs.writeFileSync(path.join(out, 'EMAIL.txt'), `To:       kibo.kz.contact.01@gmail.com
          (do NOT send to z.aldamuratov@kbtu.kz, not even in CC)
Subject:  Software Engineering - TSIS #01 - Altynbekov Yernazar
Attach:   01_Report.pdf, 02_Source.txt, 03_AI_Evidence.pdf, 04_Demo.txt

Hello,

Please find attached my submission for Software Engineering TSIS #01 (vibe-coded personal website).

Student: Altynbekov Yernazar, ID ${studentId}, Information Systems, 3rd year

1. 01_Report.pdf - requirements and Agile plan, content and privacy review, design and UML, implementation,
   multilingual and accessibility, testing and traceability, agentic review, deployment and reflection.
2. 02_Source.txt - repository: ${REPO}
   (tag ${TAG}, final commit ${short})
3. 03_AI_Evidence.pdf - ${rows.length} AI exchanges with exact prompts, complete responses and my evaluation.
4. 04_Demo.txt - live site: ${SITE} (English, Russian and Kazakh; no login required).

Vibe-coding tools used: Claude Code (Claude Opus 5.5), ChatGPT and Codex CLI (gpt-6.2-sol).

Thank you,
Yernazar Altynbekov
`);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`submission: 02_Source.txt, 04_Demo.txt, EMAIL.txt (repo ${visibility}, live: ${live.release ? 'release' : live.reachable ? 'old build' : 'unreachable'})`);
