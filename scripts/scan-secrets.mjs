// Scan the FULL git history (every commit, every branch and tag) for secrets and private data
// before the repository is made public. Prints findings; exit code 1 if any.
//   node scripts/scan-secrets.mjs [--report docs/report/security-scan.md]
// The student ID pattern is read from ../about/about_me.md when it exists, so it is not written here.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', maxBuffer: 1 << 30 });

// a@b.co is the fake address typed into the form in tests/form.spec.ts.
const allowedEmails = new Set(['y_altynbekov@kbtu.kz', 'a@b.co']);
const rules = [
  ['GitHub token', /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})/],
  ['OpenAI / Anthropic key', /\b(sk-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{20,})/],
  ['AWS key', /\bAKIA[0-9A-Z]{16}\b/],
  ['Slack token', /\bxox[abpr]-[A-Za-z0-9-]{10,}/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['Private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['Password assignment', /(?<![\w-])(password|passwd|pwd|secret|ftp_pass)\s*[:=]\s*['"]?[^\s'"`,;)]{4,}/i],
  ['Access key value', /\baccessKey\s*:\s*['"][^'"]{8,}['"]/],
  ['Phone number (KZ)', /(\+7|\b8)[\s(-]*7\d{2}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}\b/]
];
const ids = new Set();
const aboutPath = path.join(root, '..', 'about', 'about_me.md');
if (fs.existsSync(aboutPath)) {
  const m = fs.readFileSync(aboutPath, 'utf8').match(/Student ID \| (\S+) \|/);
  if (m) ids.add(m[1]);
}
// title-page data of the submission PDFs, kept outside the repository
const identityPath = path.join(root, '..', 'reference', 'submission-style', 'submission-identity.json');
if (fs.existsSync(identityPath)) {
  const sid = JSON.parse(fs.readFileSync(identityPath, 'utf8')).studentId;
  if (sid) ids.add(sid);
}
for (const sid of ids) rules.push(['Student ID', new RegExp(sid.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))]);

const commits = git('rev-list', '--all').trim().split('\n');
const files = new Set(git('log', '--all', '--name-only', '--format=').split('\n').filter(Boolean));
const findings = [];

const sensitiveName = /(^|\/)(\.env(\..*)?|.*\.pem|.*\.key|id_rsa.*|credentials.*\.json|.*\.p12|\.npmrc)$/;
for (const f of files) if (sensitiveName.test(f) && !f.endsWith('.example')) findings.push(['Sensitive file name', f, '']);
for (const f of files) if (/^(about|evidence|research|reviews|prompts)\//.test(f)) findings.push(['Material that must stay outside', f, '']);

const patch = git('log', '-p', '--all', '--no-color', '--format=@@COMMIT %H', '--', '.', ':(exclude)package-lock.json');
let commit = '';
let file = '';
for (const line of patch.split('\n')) {
  if (line.startsWith('@@COMMIT ')) { commit = line.slice(9, 16); continue; }
  if (line.startsWith('+++ b/')) { file = line.slice(6); continue; }
  if (!line.startsWith('+') || line.startsWith('+++')) continue;
  if (/\.(png|jpe?g|webp|avif|woff2?)$/.test(file)) continue;
  const text = line.slice(1);
  for (const [name, re] of rules) {
    if (!re.test(text)) continue;
    // never repeat the private value itself in the output
    const shown = name === 'Student ID' ? text.trim().replace(re, '[redacted ID]') : text.trim();
    findings.push([name, `${commit} ${file}`, shown.slice(0, 140)]);
  }
  for (const m of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) {
    const e = m[0].toLowerCase();
    if (allowedEmails.has(e) || /@(example|users\.noreply\.github)\./.test(e) || /\.(png|svg|webp|jpg|woff2?)$/.test(e)) continue;
    findings.push(['E-mail address', `${commit} ${file}`, e]);
  }
}

const unique = [...new Map(findings.map((f) => [f.join('|'), f])).values()];
const summary = `scan-secrets: ${commits.length} commits, ${files.size} paths ever tracked, ${unique.length} finding(s)`;
console.log(summary);
for (const [name, where, text] of unique) console.log(`- ${name}: ${where} ${text}`);

const idx = process.argv.indexOf('--report');
if (idx > 0) {
  const out = path.resolve(root, process.argv[idx + 1]);
  const head = git('rev-parse', '--short', 'HEAD').trim();
  const body = [
    '# Secret and private-data scan of the full git history',
    '',
    `Run: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC, HEAD \`${head}\`, command \`node scripts/scan-secrets.mjs\`.`,
    '',
    `Result: **${commits.length} commits** (all branches and tags), **${files.size} paths** ever tracked, **${unique.length} finding(s)**.`,
    '',
    'Checked: GitHub/OpenAI/Anthropic/AWS/Slack/Google tokens, private key blocks, password/secret assignments,',
    'non-empty Web3Forms access keys, Kazakh phone numbers, the student ID (pattern read from about_me, not stored here),',
    'every e-mail address except `y_altynbekov@kbtu.kz`, sensitive file names (`.env*`, `*.pem`, `*.key`, credentials),',
    'and tracked files from `about/`, `evidence/`, `research/`, `reviews/`, `prompts/` (they must stay outside the repo).',
    '',
    unique.length ? '| Rule | Where | Text |\n|---|---|---|\n' + unique.map((f) => `| ${f[0]} | ${f[1]} | ${f[2].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\|/g, '\\|')} |`).join('\n') : 'No findings.',
    ''
  ].join('\n');
  fs.writeFileSync(out, body);
  console.log(`report: ${path.relative(root, out)}`);
}
process.exit(unique.length ? 1 : 0);
