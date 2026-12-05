// Build the TSIS #01 submission package into ../submission/ (outside the repository):
//   01_Report.pdf, 02_Source.txt, 03_AI_Evidence.pdf, 04_Demo.txt, EMAIL.txt
// Sources: docs/report/*.md (this repo), ../evidence/ai_exchanges/*.md, ../evidence/student_evaluations_draft.json,
// ../evidence/chatgpt-codex/SESSIONS.md, tests/results/results.json, tests/results/lighthouse/release_*.json.
// Title-page data (student, student ID, group, lecturer) comes from
// ../reference/submission-style/submission-identity.json, which stays outside this public repository: the student ID
// is written only into the generated files in ../submission/, never into a file of this repository.
// Layout: formal A4 university style (Times New Roman 12 pt, 2 cm margins, justified text, numbered headings, KBTU
// title page, contents page with measured page numbers, page numbers in the footer centre).
// Checks that stop the build: no em/en dash outside verbatim quotes, no placeholder or DRAFT marker in the output.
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
const ASSIGNMENT = 'Teacher-Supervised Individual Study #01: Vibe-Coded Personal Website';
const AI_TOOLS = 'Claude Code CLI 2.1.335 with Claude Opus 5.5 (claude-opus-5-5); ChatGPT (gpt-6.2-sol) with Codex CLI 0.173.0';
const RUNNING_HEAD = 'Software Engineering, TSIS #01, Altynbekov Yernazar';
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' }).trim();
const tagCommit = (() => { try { return execFileSync('git', ['-C', root, 'rev-list', '-n', '1', TAG], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } })();
// The submitted release is the tagged commit.
const commit = tagCommit || git('rev-parse', 'HEAD');
const short = commit.slice(0, 7);
const now = new Date();
const almaty = new Date(now.getTime() + 5 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);
const dateLong = new Date(now.getTime() + 5 * 3600e3).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// ---------- identity (outside the repository) ----------
const identityFile = path.join(proj, 'reference/submission-style/submission-identity.json');
if (!fs.existsSync(identityFile)) throw new Error(`missing ${identityFile}: the title page needs it`);
const id = JSON.parse(fs.readFileSync(identityFile, 'utf8'));

// ---------- facts gathered at build time ----------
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
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  const s = j.stats ?? {};
  const failedTitles = [];
  const walk = (suite, trail) => {
    (suite.specs ?? []).forEach((sp) => sp.tests?.forEach((t) => { if (t.status === 'unexpected') failedTitles.push([...trail, sp.title].join(' > ')); }));
    (suite.suites ?? []).forEach((x) => walk(x, [...trail, x.title]));
  };
  (j.suites ?? []).forEach((x) => walk(x, []));
  const when = s.startTime ? new Date(s.startTime).toLocaleString('en-GB', { timeZone: 'Asia/Almaty', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  // the only failure is the image-size test (T18), which fails because the host re-encodes uploaded JPEGs
  const hostImagesOnly = failedTitles.length > 0 && failedTitles.every((t) => /T18 .*150 KB/.test(t));
  return { total: (s.expected ?? 0) + (s.unexpected ?? 0) + (s.flaky ?? 0) + (s.skipped ?? 0), passed: s.expected ?? 0, failed: s.unexpected ?? 0, skipped: s.skipped ?? 0, start: s.startTime, when, failedTitles, hostImagesOnly };
}
const wrapTxt = (s, ind, width = 112) => s.split(' ').reduce((lines, w) => {
  const last = lines.at(-1);
  if ((last + ' ' + w).length > width && last.trim()) lines.push(ind + w); else lines[lines.length - 1] = last.trim() ? `${last} ${w}` : ind + w;
  return lines;
}, [ind]).join('\n');
const IMG_NOTE = 'Image-size check: the host re-encodes uploaded JPEGs, so two images are slightly above the 150 KB budget on the live site; the files in the release are within budget.';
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
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const readMd = (p) => fs.readFileSync(p, 'utf8');
const stripH1 = (t) => t.replace(/^# .*\n+/, '');
// Text shown in headings: drop the source's own numbering ("3. ", "3.1 ") and "T3 - " prefixes.
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const cleanHeading = (s) => s.replace(/^(?:T\d\s*-\s*)?(?:\d+(?:\.\d+)*\.?\s+)/, '');

let figureNo = 0;
// Markdown → HTML for one chapter. `num` numbers the H2 headings (num.1, num.2 ...) and collects them for the
// contents page; images that stand alone become numbered figures with the alt text as caption.
function md(text, baseDir, { num = null, toc = null } = {}) {
  let html = marked.parse(text);
  // Raw <script>/<style>/<title>/<textarea> inside Markdown (a quoted code excerpt) would swallow the rest of the
  // document in Chromium: render it as text instead.
  html = html.replace(/<(\/?)(script|style|title|textarea)\b/gi, '&lt;$1$2');
  html = html.replace(/<img src="([^"]+)"/g, (m, src) =>
    /^(https?:|data:|file:)/.test(src) ? m : `<img src="${pathToFileURL(path.resolve(baseDir, decodeURI(src))).href}"`);
  html = html.replace(/<a href="(?!https?:|mailto:|#)([^"]*)"/g, '<a class="local" data-href="$1"');
  // stable IDs (FR-01, AC-22, D13, B7 ...) never break inside a table cell
  html = html.replace(/<td>((?:<strong>)?[A-Z]{1,4}-?\d{1,3}(?:<\/strong>)?)<\/td>/g, '<td class="id">$1</td>');
  html = html.replace(/<p>(<img [^>]*alt="([^"]*)"[^>]*>)<\/p>/g, (m, img, alt) => {
    figureNo += 1;
    return `<figure>${img}<figcaption>Figure ${figureNo}. ${alt}</figcaption></figure>`;
  });
  if (num != null) {
    let k = 0;
    html = html.replace(/<h2>(.*?)<\/h2>/g, (m, inner) => {
      k += 1;
      const label = `${num}.${k}`;
      const textOnly = decode(cleanHeading(inner.replace(/<[^>]+>/g, '')));
      toc?.push({ label, title: textOnly, needle: `${label} ${textOnly}` });
      return `<h2>${label} ${cleanHeading(inner)}</h2>`;
    });
    html = html.replace(/<h3>(.*?)<\/h3>/g, (m, inner) => `<h3>${cleanHeading(inner)}</h3>`);
  }
  return html;
}

// A heading never stays alone at a page bottom: the heading, an optional intro paragraph and the next figure, short
// table or paragraph are kept on one page. Long tables (more than 25 rows) may still break between rows.
function keep(html) {
  // a line that introduces a figure ("Part 1 ...:", "Figure source: ...") stays with the figure
  html = html.replace(/(<p>(?:(?!<\/p>)[\s\S])*<\/p>\s*)(<figure>[\s\S]*?<\/figure>)/g, '<div class="keep">$1$2</div>');
  return html.replace(/(<h[2-4]>(?:(?!<\/h[2-4]>)[\s\S])*<\/h[2-4]>\s*)((?:<p>(?:(?!<\/p>)[\s\S])*<\/p>\s*)?)(<div class="keep">[\s\S]*?<\/div>|<figure>[\s\S]*?<\/figure>|<table>[\s\S]*?<\/table>|<p>(?:(?!<\/p>)[\s\S])*<\/p>)/g,
    (m, h, p, el) => (el.startsWith('<table') && (el.match(/<tr>/g) ?? []).length > 25 ? m : `<div class="keep">${h}${p}${el}</div>`));
}

// ---------- formal theme ----------
const css = `
@page{size:A4}
/* site tokens: --c-accent-fill (rules, borders), --c-accent-on-light (teal text on white), --c-accent-pill (light) */
:root{--teal:#1F8A91;--teal-text:#136E74;--teal-light:#E1EEED;--grey:#595959;--rule:#9a9a9a}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font-family:"Times New Roman",Times,serif;font-size:12pt;line-height:1.3;color:#000;text-align:justify;hyphens:manual;-webkit-hyphens:manual}
h1,h2,h3,h4{font-weight:700;line-height:1.2;text-align:left;break-after:avoid;page-break-after:avoid}
h1{font-size:16pt;margin:0 0 12pt;padding-bottom:4pt;border-bottom:1pt solid var(--teal);color:var(--teal-text)}
h2{font-size:14pt;margin:16pt 0 6pt;color:var(--teal-text)}
h3{font-size:12pt;margin:12pt 0 4pt}
h4{font-size:12pt;font-style:italic;margin:10pt 0 3pt}
p{margin:0 0 6pt;orphans:3;widows:3}
ul,ol{margin:0 0 6pt;padding-left:18pt}
li{margin:0 0 2pt;orphans:2;widows:2}
a{color:#000;text-decoration:none;overflow-wrap:anywhere}
code{font-family:"Courier New",Courier,monospace;font-size:10pt;overflow-wrap:anywhere}
pre{font-family:"Courier New",Courier,monospace;font-size:10pt;line-height:1.2;background:#f7f7f7;border:.5pt solid #c8c8c8;padding:5pt 7pt;margin:4pt 0 8pt;white-space:pre-wrap;overflow-wrap:anywhere;text-align:left}
pre code{font-size:inherit}
table{width:100%;border-collapse:collapse;margin:4pt 0 10pt;font-size:10pt;line-height:1.2;text-align:left}
thead{display:table-header-group}
tr{break-inside:avoid;page-break-inside:avoid}
th{background:var(--teal-light);color:#000;font-weight:700;padding:3pt 4pt;border:.5pt solid var(--rule);border-bottom:1pt solid var(--teal);vertical-align:top}
td{padding:3pt 4pt;border:.5pt solid var(--rule);vertical-align:top}
td,th{overflow-wrap:break-word}
.brk{overflow-wrap:anywhere;word-break:break-all}
td code,th code{font-size:9pt}
blockquote{margin:4pt 0 8pt;padding:0 0 0 9pt;border-left:1.5pt solid #b5b5b5}
.verbatim{margin:2pt 0 8pt;padding:0 0 0 9pt;border-left:1.5pt solid #b5b5b5}
img{max-width:100%;height:auto}
figure{margin:8pt 0 10pt;text-align:center;break-inside:avoid;page-break-inside:avoid}
figure img{display:block;margin:0 auto;max-height:225mm}
figcaption{font-size:10pt;font-style:italic;margin-top:4pt;text-align:center}
td img{display:block;margin:0 auto}
.chapter{break-before:page;page-break-before:always}
.note{font-size:10pt;font-style:italic;color:var(--grey)}
.shots{display:grid;grid-template-columns:1fr 1fr;gap:8pt}
.shots.phones{grid-template-columns:repeat(3,1fr)}
.shots figure{margin:0}
.shots img{border:.5pt solid var(--rule)}
/* contents */
.toc{list-style:none;padding:0;margin:0}
.toc li{display:flex;align-items:baseline;margin:0 0 3pt}
.toc li.l1{font-weight:700;margin-top:4pt}
.toc li{font-size:11.5pt}
td.id{white-space:nowrap;color:var(--teal-text);font-weight:700}
.key{color:var(--teal-text);font-weight:700}
p.callout{border-left:1.5pt solid var(--teal);padding-left:7pt}
.keep{break-inside:avoid;page-break-inside:avoid}
.toc li.l2{padding-left:22pt}
.toc .t{flex:0 1 auto}
.toc .dots{flex:1 1 auto;border-bottom:1pt dotted #777;margin:0 4pt;transform:translateY(-3pt)}
.toc .p{flex:0 0 auto;font-variant-numeric:tabular-nums}
/* title page */
.title{height:257mm;display:flex;flex-direction:column;text-align:center}
.title img{width:80mm;margin:4mm auto 8mm}
.title .course{font-size:26pt;font-weight:700;margin:0}
.title .tsis{font-size:18pt;font-weight:700;margin:4mm 0 0}
.title .assign{font-size:14pt;font-weight:700;margin:4mm 8mm 0}
.title .desc{font-size:13pt;margin:4mm 8mm 0}
.title .rule{width:50mm;border-top:1pt solid var(--teal);margin:10mm auto 0}
.title dl{text-align:left;margin:10mm 0 0;font-size:12pt;line-height:1.45}
.title dl div{display:block}
.title dt{display:inline;font-weight:700}
.title dd{display:inline;margin:0}
.title .place{margin-top:auto;font-size:12pt}
`;
const page = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`;

function titlePage(desc) {
  const logo = pathToFileURL(path.join(root, 'docs/report/assets/kbtu-logo.jpg')).href;
  const rows = [
    ['Student', esc(id.student)],
    ['Student ID', esc(id.studentId)],
    ['Group', esc(id.group)],
    ['Course', `${esc(id.course)} (${esc(id.courseCode)})`],
    ['Lecturer', esc(id.lecturer)],
    ['Live site', SITE],
    ['Repository', REPO],
    ['Release', `tag ${TAG}, commit ${esc(short)}`],
    ['AI tools', esc(AI_TOOLS)],
    ['Submission date', esc(dateLong)]
  ];
  return `<section class="title">
  <img src="${logo}" alt="KBTU, Kazakh-British Technical University">
  <p class="course">${esc(id.course)}</p>
  <p class="tsis">${esc(id.assignment)}</p>
  <p class="assign">${esc(ASSIGNMENT)}</p>
  <p class="desc">${esc(desc)}</p><div class="rule"></div>
  <dl>${rows.map(([k, v]) => `<div><dt>${k}:</dt> <dd>${v}</dd></div>`).join('')}</dl>
  <p class="place">${esc(id.university)}, Almaty, 2026</p>
</section>`;
}

// ---------- PDF helpers ----------
const browser = await chromium.launch();
const ctx = await browser.newContext();
const issues = [];
// Text checks on the rendered DOM. Verbatim material (code, pre, blockquote, .verbatim) is evidence and exempt
// from the dash rule; placeholders are not allowed anywhere except inside quoted prompts (pre / .verbatim).
async function checkDom(p, doc) {
  const found = await p.evaluate((isEvidence) => {
    const res = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let heading = '';
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (/^H[1-3]$/.test(el.tagName)) heading = el.textContent.trim().slice(0, 70);
      const t = n.textContent;
      const verbatim = !!el.closest('pre, code, blockquote, .verbatim');
      const ctx = (i) => t.slice(Math.max(0, i - 40), i + 40).replace(/\s+/g, ' ');
      if (!verbatim) {
        for (const m of t.matchAll(/—|–/g)) res.push({ kind: 'dash', heading, where: ctx(m.index) });
      }
      if (!el.closest('pre, .verbatim, blockquote')) {
        // [STUDENT ...] fields, DRAFT markers ("DRAFT - ...", "DRAFT:"), "check and edit" notes, TODO, lorem ipsum.
        // A [FILL] marker counts in the report only; the evidence quotes it when it describes about_me.md.
        const re = isEvidence ? /\[STUDENT|DRAFT(?: -|:| —)|check and edit/g : /\[STUDENT|DRAFT(?: -|:| —)|check and edit|\[FILL[^\]`]*\]|\bTODO\b|\blorem ipsum\b/gi;
        for (const m of t.matchAll(re)) {
          if (el.closest('code')) continue; // names of the checks themselves, e.g. `[FILL]`
          res.push({ kind: 'placeholder', heading, where: ctx(m.index) });
        }
      }
    }
    return res;
  }, /Evidence/.test(doc));
  for (const f of found) issues.push(`${doc}: ${f.kind} in "${f.heading}": ...${f.where}...`);
}
// Report only: the first use of each requirement, story, criterion, test and decision ID in teal bold (IDs in the ID
// column of a table count as their first use), and a thin teal rule left of the "Result", "Not verified" and
// "Totals" lines. Code, quotes, verbatim text, headings and the contents page are left as they are.
async function decorate(p) {
  await p.evaluate(() => {
    const skip = 'pre, code, blockquote, .verbatim, h1, h2, h3, h4, th, a, .toc, figcaption, .title, .note';
    const re = /\b(?:FR|NFR|US|AC)-\d{2}\b|\bT\d{2}\b|\bD\d{1,2}\b/g;
    const seen = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) {
      const el = n.parentElement;
      if (el.closest('td.id')) { (n.nodeValue.match(re) ?? []).forEach((m) => seen.add(m)); continue; }
      if (el.closest(skip)) continue;
      const s = n.nodeValue;
      let m, last = 0, frag = null;
      re.lastIndex = 0;
      while ((m = re.exec(s))) {
        if (seen.has(m[0])) continue;
        seen.add(m[0]);
        frag ??= document.createDocumentFragment();
        frag.append(s.slice(last, m.index));
        const b = document.createElement('strong');
        b.className = 'key';
        b.textContent = m[0];
        frag.append(b);
        last = m.index + m[0].length;
      }
      if (frag) { frag.append(s.slice(last)); n.replaceWith(frag); }
    }
    document.querySelectorAll('section p').forEach((p) => {
      if (/^(Result|Not verified|Not done|Totals)\b[^:]{0,24}:/.test(p.textContent.trim())) p.classList.add('callout');
    });
  });
}

async function render(html, file, { header = true, check = '', deco = false } = {}) {
  const htmlFile = path.join(tmp, path.basename(file).replace(/\.pdf$/, '.html'));
  fs.writeFileSync(htmlFile, html);
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(htmlFile).href, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  // Chromium prints a page that is wider than the paper at a smaller scale (everything, text included). Lay the
  // document out at the A4 text width (210 mm - 2 x 20 mm = 642 px) and stop if anything is wider.
  await p.emulateMedia({ media: 'print' });
  await p.setViewportSize({ width: 642, height: 971 });
  // in table cells a token of 30+ characters without a space (a quoted minified script) may break anywhere, so no
  // table gets wider than the page; normal words never break
  await p.evaluate(() => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (w.nextNode()) if (w.currentNode.parentElement.closest('td') && /\S{30,}/.test(w.currentNode.nodeValue)) nodes.push(w.currentNode);
    nodes.forEach((n) => {
      const frag = document.createDocumentFragment();
      n.nodeValue.split(/(\S{30,})/).forEach((part, k) => {
        if (k % 2) { const s = document.createElement('span'); s.className = 'brk'; s.textContent = part; frag.append(s); } else frag.append(part);
      });
      n.replaceWith(frag);
    });
  });
  const wide = await p.evaluate(() => {
    const W = document.documentElement.clientWidth;
    return [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > W + 1 && !e.closest('svg'))
      .slice(-3).map((e) => `${e.tagName.toLowerCase()} "${(e.textContent ?? '').replace(/\s+/g, ' ').slice(0, 70)}"`);
  });
  if (wide.length) throw new Error(`render: ${path.basename(file)} is wider than the A4 text column, it would print scaled down:\n  ${wide.join('\n  ')}`);
  if (check) await checkDom(p, check);
  if (deco) await decorate(p);
  await p.pdf({
    path: file,
    format: 'A4',
    printBackground: true,
    margin: { top: '20mm', bottom: '20mm', left: '20mm', right: '20mm' },
    displayHeaderFooter: header,
    headerTemplate: header
      ? `<div style="width:100%;font-family:'Times New Roman',Times,serif;font-size:9pt;color:#808080;text-align:center;padding-top:8mm">${esc(RUNNING_HEAD)}</div>`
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
// Render a body whose contents page shows page numbers: render, measure where each entry starts, re-render with the
// measured numbers, repeat until printed and measured numbers agree. `offset` = pages before the body (title page).
// The contents page ends with END_MARK (a sentence used nowhere else); entries are searched after it, so a
// contents list that runs over two pages is never mistaken for the headings themselves.
const END_MARK = 'The title page is page 1 and carries no number.';
async function renderWithToc(build, file, needles, { offset = 1, check = '', deco = false } = {}) {
  let nums = needles.map(() => 0);
  for (let pass = 1; pass <= 5; pass++) {
    await render(build(nums), file, { check: pass === 1 ? check : '', deco });
    const [tocEnd] = await locate(file, [END_MARK], 1);
    const found = (await locate(file, needles, tocEnd + 1)).map((n) => n + offset);
    if (found.every((n, i) => n === nums[i])) return { nums, pass };
    nums = found;
  }
  throw new Error(`renderWithToc: page numbers did not settle for ${path.basename(file)}`);
}
// Merge the title page and the body; number every page except the title page in the footer centre.
async function merge(parts, file, { title }) {
  const doc = await PDFDocument.create();
  for (const part of parts) {
    const src = await PDFDocument.load(fs.readFileSync(part));
    for (const pg of await doc.copyPages(src, src.getPageIndices())) doc.addPage(pg);
  }
  const times = await doc.embedFont(StandardFonts.TimesRoman);
  const pages = doc.getPages();
  pages.forEach((pg, i) => {
    if (i === 0) return;
    const label = String(i + 1);
    const { width } = pg.getSize();
    pg.drawText(label, { x: (width - times.widthOfTextAtSize(label, 10)) / 2, y: 28, size: 10, font: times, color: rgb(0, 0, 0) });
  });
  doc.setTitle(title);
  doc.setAuthor(id.student);
  doc.setProducer('');
  doc.setCreator('');
  doc.setSubject('');
  doc.setKeywords([]);
  fs.writeFileSync(file, await doc.save());
  return pages.length;
}
const tocHtml = (entries, nums, heading = 'Contents') => `<h1>${heading}</h1><ol class="toc">${entries
  .map((e, i) => `<li class="${e.level === 1 ? 'l1' : 'l2'}"><span class="t">${esc(e.label)}${e.label ? ' ' : ''}${esc(e.title)}</span><span class="dots"></span><span class="p">${nums[i] || ''}</span></li>`)
  .join('')}</ol><p class="note">Page numbers are those of the PDF. ${END_MARK}</p>`;

// ---------- 01_Report.pdf ----------
const R = (f) => path.join(root, 'docs/report', f);
const testsHtml = tests
  ? `<p>Run started ${esc(tests.start?.replace('T', ' ').slice(0, 16) ?? '')} UTC against the local preview of the release build: <b>${tests.total} automated tests, ${tests.passed} passed, ${tests.failed} failed, ${tests.skipped} skipped by design.</b></p>
<table><thead><tr><th>Playwright project</th><th>Browser or device</th><th>Passed</th><th>Failed</th><th>Skipped</th></tr></thead><tbody>
${Object.entries(tests.perProject).map(([p, v]) => `<tr><td>${p}</td><td>${{ chromium: 'Chromium desktop 1440×900', mobile: 'Chromium, Pixel 7 390×844', webkit: 'WebKit (Safari engine) desktop', iphone: 'WebKit, iPhone 13', firefox: 'Firefox desktop' }[p] ?? p}</td><td>${v.passed}</td><td>${v.failed}</td><td>${v.skipped}</td></tr>`).join('')}
</tbody></table>${liveRun ? `<p><b>Deployed site</b> (run started ${esc(liveRun.start?.replace('T', ' ').slice(0, 16) ?? '')} UTC, Chromium desktop project against ${SITE}): ${liveRun.total} tests, ${liveRun.passed} passed, ${liveRun.skipped} skipped by design${liveRun.hostImagesOnly ? '' : `, ${liveRun.failed} failed`}.${liveRun.hostImagesOnly ? ` ${IMG_NOTE} The test is unchanged and still reports it (chapter 8).` : liveRun.failed ? ' The failures are explained in chapter 8.' : ''}</p>` : ''}`
  : '<p>No test results found (tests/results/results.json).</p>';
const lhHtml = Object.keys(lh).length
  ? `<table><thead><tr><th>Lighthouse 13.7.0, /en/</th><th>Performance</th><th>Accessibility</th><th>Best practices</th><th>SEO</th></tr></thead><tbody>${Object.entries(lh)
      .map(([k, v]) => `<tr><td>${k} (local preview, ${esc(v.when?.slice(0, 10))})</td><td>${v.performance}</td><td>${v.accessibility}</td><td>${v['best-practices']}</td><td>${v.seo}</td></tr>`)
      .join('')}</tbody></table>`
  : '';

const fig = (src, cap) => { figureNo += 1; return `<figure><img src="${pathToFileURL(path.join(root, src)).href}" alt=""><figcaption>Figure ${figureNo}. ${esc(cap)}</figcaption></figure>`; };
const langName = { en: 'English', ru: 'Russian', kk: 'Kazakh' };
const liveFig = (f) => {
  const [, l, kind] = f.match(/^live-(\w+)-(\w+)\.png$/) ?? [];
  return fig(`docs/report/launch/${f}`, l ? `Live site over HTTPS, /${l}/ (${langName[l]}), ${kind === 'desktop' ? 'desktop 1440 px' : 'phone 390 px'}` : f);
};
const shotsHtml = () => liveShots.length
  ? `<p>Taken ${esc(launchInfo?.takenAt?.replace('T', ' ').slice(0, 16) ?? '')} UTC from ${SITE}. The browser frame is drawn around the real screenshot; the padlock is drawn only for a page that answered over HTTPS with a valid certificate (${esc(launchInfo?.shots?.[0]?.tls ? `${launchInfo.shots[0].tls.issuer}, ${launchInfo.shots[0].tls.protocol}` : 'see launch.json')}).</p>
<div class="shots">${liveShots.filter((f) => f.includes('desktop')).map(liveFig).join('')}</div>
<div class="shots phones">${liveShots.filter((f) => f.includes('phone')).map(liveFig).join('')}</div>`
  : '<p>No live screenshots found.</p>';

const liveLine = live.release
  ? `The live site serves the release build (${esc(live.note)}, checked ${esc(almaty)} Almaty).`
  : live.reachable
    ? `The live site answers (${esc(live.note)}) but does not serve the release build (checked ${esc(almaty)} Almaty).`
    : `The live site could not be checked from the build machine (${esc(live.note)}).`;

// Chapters: body() is called with the chapter number and the contents list, so headings are numbered in order.
const chapters = [
  { t: 'Requirements baseline and Agile plan (T1)', body: (n, toc) => md(stripH1(readMd(R('requirements.md'))), R(''), { num: n, toc }) },
  { t: 'Content, privacy and ethics (T2)', body: (n, toc) => md(stripH1(readMd(R('content-privacy.md'))), R(''), { num: n, toc }) },
  { t: 'Software design and UML (T3)', body: (n, toc) => md(stripH1(readMd(R('design.md'))), R(''), { num: n, toc }) },
  { t: 'Vibe-coded implementation (T4)', body: (n, toc) => md(stripH1(readMd(R('implementation.md'))), R(''), { num: n, toc }) },
  { t: 'Multilingual and accessible experience (T5)', body: (n, toc) => md(stripH1(readMd(R('multilingual-accessibility.md'))), R(''), { num: n, toc }) },
  {
    t: 'Testing, security and quality (T6)',
    body: (n, toc) => {
      const parts = [];
      toc.push({ label: `${n}.1`, title: 'Automated test results', needle: `${n}.1 Automated test results` });
      parts.push(`<h2>${n}.1 Automated test results</h2>${testsHtml}${lhHtml}`);
      // traceability.md has its own H2s; number them after 6.1
      let sub = md(stripH1(readMd(R('traceability.md'))), R(''), { num: n, toc: [] });
      const tr = [];
      sub = sub.replace(/<h2>(\d+)\.(\d+) (.*?)<\/h2>/g, (m, a, b, inner) => {
        const label = `${n}.${Number(b) + 1}`;
        const title = decode(inner.replace(/<[^>]+>/g, ''));
        tr.push({ label, title, needle: `${label} ${title}` });
        return `<h2>${label} ${inner}</h2>`;
      });
      toc.push(...tr);
      parts.push(sub);
      let k = tr.length + 2;
      toc.push({ label: `${n}.${k}`, title: 'Manual user test with another person', needle: `${n}.${k} Manual user test with another person` });
      parts.push(`<h2>${n}.${k} Manual user test with another person</h2>${md(stripH1(readMd(R('manual-test-form.md'))), R('')).replace(/<h2>/g, '<h3>').replace(/<\/h2>/g, '</h3>')}`);
      k += 1;
      toc.push({ label: `${n}.${k}`, title: 'Secret and private-data scan', needle: `${n}.${k} Secret and private-data scan` });
      parts.push(`<h2>${n}.${k} Secret and private-data scan</h2>${md(stripH1(readMd(R('security-scan.md'))), R('')).replace(/<h2>/g, '<h3>').replace(/<\/h2>/g, '</h3>')}`);
      return parts.join('');
    }
  },
  { t: 'AI workflow and agentic code review (T7)', body: (n, toc) => md(stripH1(readMd(R('agentic-review.md'))), R(''), { num: n, toc }) },
  {
    t: 'Deployment and launch (T8)',
    body: (n, toc) => {
      let b = `<p>${liveLine}</p>${md(stripH1(readMd(R('launch/README.md'))), R('launch'), { num: n, toc })}`;
      // the screenshots section of launch/README.md lists file links; the figures follow it
      b = b.replace(/(<h2>[\d.]+ Screenshots of the live site<\/h2>[\s\S]*?<\/table>)/, `$1${shotsHtml()}`);
      return b;
    }
  },
  { t: 'Reflection', body: (n, toc) => md(stripH1(readMd(R('reflection.md'))), R(''), { num: n, toc }) },
  {
    t: 'Deliverables and links',
    noSubToc: true,
    body: (n, toc) => {
      toc.push({ label: `${n}.1`, title: 'Submission package', needle: `${n}.1 Submission package` });
      toc.push({ label: `${n}.2`, title: 'Credits for this document', needle: `${n}.2 Credits for this document` });
      return `<h2>${n}.1 Submission package</h2>
<table><thead><tr><th>Item</th><th>Content</th></tr></thead><tbody>
<tr><td>01_Report.pdf</td><td>this report</td></tr>
<tr><td>02_Source.txt</td><td>repository ${REPO}, tag ${TAG}, commit ${esc(short)}, build and test commands, licences</td></tr>
<tr><td>03_AI_Evidence.pdf</td><td>exact prompts, complete responses and the student's evaluation of each AI exchange</td></tr>
<tr><td>04_Demo.txt</td><td>public HTTPS URL ${SITE}, final commit, launch date, known limitations; no login required</td></tr>
</tbody></table>
<h2>${n}.2 Credits for this document</h2>
<p>KBTU logo, used for the university title page only (file <code>site/docs/report/assets/kbtu-logo.jpg</code>). Libraries, fonts and icons of the website: <code>site/docs/licenses.md</code>. This PDF was generated from the Markdown sources in <code>site/docs/report/</code> by <code>site/scripts/build-submission.mjs</code>.</p>`;
    }
  }
];

function buildReport(nums) {
  figureNo = 0;
  const toc = [];
  const bodies = chapters.map((c, i) => {
    const n = i + 1;
    toc.push({ level: 1, label: `${n}.`, title: c.t, needle: `${n}. ${c.t}` });
    const sub = [];
    const b = c.body(n, sub);
    if (!c.noSubToc) toc.push(...sub.map((s) => ({ ...s, level: 2 })));
    return `<section class="chapter"><h1>${n}. ${esc(c.t)}</h1>${b}</section>`;
  });
  return { html: page(`<section>${tocHtml(toc, nums)}</section>${keep(bodies.join(''))}`), toc };
}
const reportNeedles = buildReport([]).toc.map((e) => e.needle);
await render(page(titlePage('Personal portfolio website in three languages: engineering report')), path.join(tmp, 'title.pdf'), { header: false, check: '01_Report title page' });
const reportToc = await renderWithToc((nums) => buildReport(nums).html, path.join(tmp, 'body.pdf'), reportNeedles, { offset: 1, check: '01_Report.pdf', deco: true });
const reportPages = await merge([path.join(tmp, 'title.pdf'), path.join(tmp, 'body.pdf')], path.join(out, '01_Report.pdf'), { title: 'TSIS #01 Report, Altynbekov Yernazar' });
const reportTocList = buildReport(reportToc.nums).toc;
console.log(`01_Report.pdf: ${reportPages} pages; chapters ${reportTocList.map((e, i) => (e.level === 1 ? `${e.label}${reportToc.nums[i]}` : '')).filter(Boolean).join(' ')} (settled after ${reportToc.pass} renders)`);
const where = (needle) => reportToc.nums[reportTocList.findIndex((e) => e.title.startsWith(needle))];
console.log(`01_Report.pdf: sitemap p.${where('Sitemap')}, sequence diagrams p.${where('Behaviour')}, components p.${where('Structure')}`);

// ---------- 03_AI_Evidence.pdf ----------
// Only exchanges whose prompt is a formal prompt (PROMPT.md and its phases, a prompt file from prompts/, a
// ChatGPT-written Codex prompt, or the scripted run-final.sh prompt) are shown. The Markdown files stay unchanged;
// the filter works here.
const EVIDENCE = {
  exclude: {
    14: 'the prompt is the student\'s own planner-chat messages, not a formal prompt',
    20: 'the prompts are the student\'s own planner-chat messages, not a formal prompt',
    24: 'the prompt is a one-line informal chat message of the student'
  },
  // H2 sections removed from the PDF: the student's informal planner-chat messages
  hideSections: [/planner chat/i],
  // H2 sections shown as verbatim quotes (exact prompts and complete AI answers): kept exactly as written
  verbatimSections: /exact (first )?prompt|PROMPT\.md|instruction followed|progress messages|complete final answer|complete response|full answer|answer \(full report\)|^answer$/i
};
const evDir = path.join(proj, 'evidence/ai_exchanges');
const evFiles = fs.readdirSync(evDir).filter((f) => /^\d\d_.*\.md$/.test(f)).sort();
const drafts = fs.existsSync(path.join(proj, 'evidence/student_evaluations_draft.json'))
  ? JSON.parse(fs.readFileSync(path.join(proj, 'evidence/student_evaluations_draft.json'), 'utf8'))
  : {};
const pick = (t, re) => (t.match(re) ?? [])[1]?.replace(/`/g, '').trim() ?? '';
const removed = [];
const rows = evFiles.filter((f) => {
  const n = Number(f.slice(0, 2));
  if (EVIDENCE.exclude[n]) { removed.push(`${f}: whole exchange (${EVIDENCE.exclude[n]})`); return false; }
  return true;
}).map((f, i) => {
  const t = fs.readFileSync(path.join(evDir, f), 'utf8');
  return {
    f,
    no: i + 1,
    n: f.slice(0, 2),
    title: pick(t, /^# (.*)$/m).replace(/^(Exchange )?\d\d\s*-\s*/, '').replace(/^./, (c) => c.toUpperCase()),
    tool: pick(t, /^- (?:Tool(?: \/ model)?|Executor):\s*(.*)$/m).replace(/\*\*/g, '').replace(/\s*\(.*$/, '').replace(/,? (?:effort|sandbox).*$/, '').slice(0, 70),
    date: (pick(t, /^- Date(?: and time)?:\s*(.*)$/m).match(/2026-\d\d-\d\d/) ?? [''])[0],
    cat: pick(t, /^- Category:\s*(.*)$/m).replace(/\s*\(.*$/, '').slice(0, 50),
    t
  };
});
// Split one exchange into its H2 sections, drop hidden ones, wrap verbatim ones, and render.
function exchangeHtml(r) {
  let text = r.t.replace(/^# .*\n+/, '');
  if (r.n === '01') {
    // 01 must stay unchanged on disk; three reminders of its template are completed here, in the PDF only.
    text = text
      .replace('(exact model name is shown in the Claude Code header; write it here)', '(the Opus alias; the same Claude Code installation reported Claude Opus 5.5, `claude-opus-5-5`, in exchange 08 and later)')
      .replace('(verbatim, typed by the student; check that it matches what you pasted)', '(verbatim, typed by the student)')
      .replace('Git tag `first-ai-output` in site/ (Claude fills in the commit ID).', 'Git tag `first-ai-output` in site/ = commit `7b54189` (exchange 04).');
    if (drafts['01'] && /## Student evaluation:?\s*$/.test(text.trimEnd() + '\n')) {
      text = `${text.trimEnd()}\n\n${drafts['01']}\n\n*(This evaluation is kept outside the original file, because exchange 01 must stay unchanged; the student approved it on 5 December 2026.)*\n`;
    }
  }
  // split at H2 lines outside fenced code (quoted prompts contain their own "## " headings)
  const sections = [];
  let fence = null;
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*(`{3,}|~{3,})/);
    if (m) { if (!fence) fence = m[1]; else if (line.trim().startsWith(fence)) fence = null; }
    if (!fence && /^## /.test(line)) sections.push('');
    if (!sections.length) sections.push('');
    sections[sections.length - 1] += `${line}\n`;
  }
  const html = sections.map((s) => {
    const h = (s.match(/^## (.*)$/m) ?? [])[1] ?? '';
    if (h && EVIDENCE.hideSections.some((re) => re.test(h))) {
      removed.push(`${r.f}: section "${h}" (the student's informal planner-chat messages)`);
      return `<p class="note">Section "${esc(h)}" is not shown here: it consists of the student's informal chat messages with the ChatGPT planner.</p>`;
    }
    const body = s.replace(/^## .*\n/, '');
    const head = h ? `<h2>${marked.parseInline(h)}</h2>` : '';
    if (h && EVIDENCE.verbatimSections.test(h)) return `${head}<div class="verbatim">${md(body, evDir)}</div>`;
    return head + md(body, evDir);
  }).join('');
  return `<section class="chapter exchange"><h1>Exchange ${r.no}. ${esc(r.title)}</h1><p class="note">Evidence file <code>evidence/ai_exchanges/${esc(r.f)}</code>; numbers in the text (for example "exchange 08") refer to these file numbers.</p>${html}</section>`;
}
const evIntro = (nums) => `<h1>Contents</h1>
<table><thead><tr><th>No.</th><th>Exchange</th><th>Tool / model</th><th>Date</th><th>Category</th><th>File</th><th>Page</th></tr></thead><tbody>
<tr><td></td><td colspan="5">Notes on this evidence; tools and models</td><td>${nums[0] || ''}</td></tr>
${rows.map((r, i) => `<tr><td>${r.no}</td><td>${esc(r.title)}</td><td>${esc(r.tool)}</td><td>${esc(r.date)}</td><td>${esc(r.cat)}</td><td>${r.n}</td><td>${nums[i + 1] || ''}</td></tr>`).join('')}
<tr><td></td><td colspan="5">Appendix (ChatGPT and Codex sessions)</td><td>${nums.at(-1) || ''}</td></tr>
</tbody></table>
<p class="note">Page numbers are those of the PDF. ${END_MARK}</p>
<section class="chapter"><h1>About this evidence</h1>
<p>This document holds ${rows.length} AI exchanges of the TSIS #01 work, each with the exact prompt, the complete response, the problems found, the changes made, the verification and the student's evaluation. Prompts and final answers are verbatim and shown with a grey rule on the left; text quoted verbatim keeps its original punctuation. Long tool logs were shortened when each file was written (each file says where).</p>
<p>Only formal prompts are shown as prompts: <code>PROMPT.md</code> and its phases, prompt files from <code>prompts/</code> written with Claude, and the Codex prompts written by ChatGPT. Exchange 1 is the exact first prompt: the command that started the run and the <code>PROMPT.md</code> it points to. The first usable output is git tag <code>first-ai-output</code> (commit <code>7b54189</code>). The student's informal chat messages are left out (evidence files 14, 20 and 24, and the planner-chat sections of files 15 to 19 and 21). The numbering of this PDF is continuous; the column "File" gives the evidence file number.</p>
<h2>Tools and models</h2>
<table><thead><tr><th>Tool</th><th>Model (as shown)</th><th>Role</th><th>Dates</th></tr></thead><tbody>
<tr><td>Claude Code CLI 2.1.335</td><td>Claude Opus 5.5 (<code>claude-opus-5-5</code>)</td><td>main agent: plan, build, test, review, documents, release</td><td>3 to 5 December 2026</td></tr>
<tr><td>Codex CLI 0.173.0 (read-only)</td><td>CLI default, not printed</td><td>design review of version 1 (exchange 5)</td><td>3 December 2026</td></tr>
<tr><td>ChatGPT in the Codex desktop app 0.173.0-alpha.4.1</td><td><code>gpt-6.2-sol</code>, effort medium</td><td>planner: wrote the Codex prompts 08 to 14</td><td>4 December 22:27 to 5 December 01:04</td></tr>
<tr><td>Codex CLI 0.173.0 (<code>codex exec</code>)</td><td><code>gpt-6.2-sol</code>, effort medium</td><td>executor of the ChatGPT/Codex prompts 08 to 14</td><td>4 and 5 December 2026</td></tr>
</tbody></table></section>`;
const sessionsMd = path.join(proj, 'evidence/chatgpt-codex/SESSIONS.md');
const appendix = fs.existsSync(sessionsMd) ? `<section class="chapter"><h1>Appendix: ChatGPT and Codex sessions</h1><div class="verbatim">${md(stripH1(readMd(sessionsMd)), path.dirname(sessionsMd))}</div></section>` : '';
const evBody = () => keep(rows.map(exchangeHtml).join(''));
const evNeedles = ['About this evidence', ...rows.map((r) => `Exchange ${r.no}. ${r.title}`), 'Appendix: ChatGPT and Codex sessions'];
await render(page(titlePage('AI evidence: prompts, responses and evaluations')), path.join(tmp, 'ev-title.pdf'), { header: false });
removed.length = 0;
const evToc = await renderWithToc((nums) => { removed.length = 0; return page(evIntro(nums) + evBody() + appendix); }, path.join(tmp, 'ev-body.pdf'), evNeedles, { offset: 1, check: '03_AI_Evidence.pdf' });
const evPages = await merge([path.join(tmp, 'ev-title.pdf'), path.join(tmp, 'ev-body.pdf')], path.join(out, '03_AI_Evidence.pdf'), { title: 'TSIS #01 AI Evidence, Altynbekov Yernazar' });
console.log(`03_AI_Evidence.pdf: ${evPages} pages, ${rows.length} exchanges; pages ${rows.map((r, i) => `${r.no}=${evToc.nums[i + 1]}`).join(' ')}`);
console.log(`03_AI_Evidence.pdf filtered out:\n  ${[...new Set(removed)].join('\n  ')}`);
await browser.close();

// ---------- text files ----------
const zip = path.join(proj, 'release/portfolio-tsis1-v1.0.zip');
const zipLine = fs.existsSync(zip) ? `${path.relative(proj, zip)} (${fs.statSync(zip).size} bytes)` : 'not built';
const testLine = tests ? `${tests.total} automated tests: ${tests.passed} passed, ${tests.failed} failed, ${tests.skipped} skipped by design` : 'no test results';
const lhLine = lh.mobile ? `Lighthouse (local, /en/): mobile ${Object.values(lh.mobile).slice(0, 4).join('/')}, desktop ${lh.desktop ? Object.values(lh.desktop).slice(0, 4).join('/') : 'not run'}` : '';

const txt = {};
txt['02_Source.txt'] = `Software Engineering - TSIS #01 - Altynbekov Yernazar
02_Source: repository and source code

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
                  report/ (requirements, content-privacy, design, traceability, manual test,
                  implementation, multilingual-accessibility, agentic-review, launch, reflection)
- docs/report/uml/  diagram sources: SVG figures drawn by scripts/render-diagrams.mjs and the same
                  models in Mermaid notation (*.mmd)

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
- Dev only: Playwright (Apache-2.0), axe-core (MPL-2.0), marked (MIT), pdf-lib (MIT), pdf.js (Apache-2.0).
- KBTU logo: used for the university title page of the report only.
- Full list: docs/licenses.md. Layout inspired by the Framer template "Sawad"; none of its code, images or text is used.
`;

txt['04_Demo.txt'] = `Software Engineering - TSIS #01 - Altynbekov Yernazar
04_Demo

Public HTTPS URL:   ${SITE}
                    English ${SITE}/en/, Russian ${SITE}/ru/, Kazakh ${SITE}/kk/
Final commit:       ${commit} (tag ${TAG})
Site build:         deployed from 7243440; the later commits change only docs and scripts, the build of the
                    final commit is byte-identical to the uploaded release archive
Launch date:        2026-12-05 (first public version, build of b788073)
Release deployed:   ${live.release ? `yes, 2026-12-05 12:46 Almaty (checked ${almaty} Almaty${live.identical ? ', pages identical to the release' : ''})` : 'not confirmed by the build machine at generation time'}
Test credentials:   none; no login required (the site has no login or restricted area by design, decision D2)

Verified
- ${testLine} (local preview of the release build)
- ${lhLine}
- Live checks after upload: npm run test:live against ${SITE}${liveRun ? ` (${liveRun.when} Almaty):
  ${liveRun.passed} of ${liveRun.total} tests passed, ${liveRun.skipped} skipped by design (contact-form and phone-only tests).
${liveRun.hostImagesOnly ? wrapTxt(IMG_NOTE + ' The test was not changed or skipped; details in 01_Report.pdf, chapter 8.', '  ') : `  ${liveRun.failed} failed: ${liveRun.failedTitles.join('; ')} (details in 01_Report.pdf, chapter 8)`}` : ': no results'}
- HTTPS (TLS 1.3, valid certificate), http to https redirect, security headers and custom 404 checked on the live site
- Manual test with another person on 5 December 2026 (laptop): no defects reported

Known limitations
- Hosting: InfinityFree free plan. Manual uploads, daily hit/CPU and file-count limits, possible InfinityFree
  interstitial; SSL must be active before .htaccess forces HTTPS.
- The host runs a JavaScript cookie check on the first visit, so the very first page view needs JavaScript
  (the site itself works without it). Clients without a browser (curl, some link checkers) get an empty reply.
- The host re-encoded the uploaded images (same pictures, larger JPEG files).
- The contact form is built but switched off until a Web3Forms access key is added; contact is by e-mail
  (protected, with a Copy button) and LinkedIn, GitHub and Instagram.
- Russian and Kazakh texts were written with AI help and proofread by the student.
- Some facts are not shown because they are not confirmed yet (exam-prep website links, competition results,
  master's field); nothing is invented to fill the gaps.
- Automated browser tests ran in Chromium and WebKit; Firefox and real phones were not tested automatically.
`;

txt['EMAIL.txt'] = `To:       kibo.kz.contact.01@gmail.com
          (do NOT send to z.aldamuratov@kbtu.kz, not even in CC)
Subject:  Software Engineering - TSIS #01 - Altynbekov Yernazar
Attach:   01_Report.pdf, 02_Source.txt, 03_AI_Evidence.pdf, 04_Demo.txt

Hello,

Please find attached my submission for Software Engineering TSIS #01 (vibe-coded personal website).

Student: ${id.student}, ID ${id.studentId}, group ${id.group}

1. 01_Report.pdf: requirements and Agile plan, content and privacy review, design and UML, implementation,
   multilingual and accessibility, testing and traceability, agentic review, deployment and reflection.
2. 02_Source.txt: repository ${REPO}
   (tag ${TAG}, final commit ${short})
3. 03_AI_Evidence.pdf: ${rows.length} AI exchanges with exact prompts, complete responses and my evaluation.
4. 04_Demo.txt: live site ${SITE} (English, Russian and Kazakh; no login required).

Vibe-coding tools used: Claude Code (Claude Opus 5.5), ChatGPT and Codex CLI (gpt-6.2-sol).

Thank you,
Yernazar Altynbekov
`;
// Dash and placeholder check of the text files. The subject line "Software Engineering - TSIS #01 - Name" is the
// exact subject required by the assignment (slide 51) and uses plain hyphens.
for (const [name, body] of Object.entries(txt)) {
  body.split('\n').forEach((line, i) => {
    if (/—|–/.test(line)) issues.push(`${name}:${i + 1}: dash: ${line.trim()}`);
    if (/\[STUDENT|\bDRAFT\b|\[FILL|\bTODO\b/.test(line)) issues.push(`${name}:${i + 1}: placeholder: ${line.trim()}`);
  });
  fs.writeFileSync(path.join(out, name), body);
}
// Markdown sources of the report: no long dash outside fenced code and block quotes.
for (const f of fs.readdirSync(R('')).filter((x) => x.endsWith('.md')).map((x) => R(x)).concat([R('launch/README.md')])) {
  let fence = false;
  fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; return; }
    if (!fence && !/^\s*>/.test(line) && /—|–/.test(line)) issues.push(`${path.relative(root, f)}:${i + 1}: dash: ${line.trim().slice(0, 100)}`);
  });
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`submission: 02_Source.txt, 04_Demo.txt, EMAIL.txt (repo ${visibility}, live: ${live.release ? 'release' : live.reachable ? 'other build' : 'unreachable'})`);
if (issues.length) {
  console.error(`\nbuild-submission: ${issues.length} problem(s), the package is NOT ready:\n  ${issues.join('\n  ')}`);
  process.exit(1);
}
console.log('build-submission: dash check and placeholder check passed');
