// Scans the built site (dist/) for things that must never ship:
// placeholders, lorem ipsum, TODOs, the student ID, phone numbers and template numbers.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.argv[2] ?? 'dist');
const rules = [
  ['placeholder [FILL]', /\[FILL/i],
  ['lorem ipsum', /lorem/i],
  ['TODO/FIXME', /\b(TODO|FIXME|TBD)\b/],
  ['student ID', /\b\d{2}B\d{6}\b/i],
  ['phone number', /\+?7[\s-]?\(?7\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/],
  ['template claim: years of experience', /years of experience/i],
  ['template claim: clients', /(\+\s?\d+\s+clients|worldwide clients|happy clients|projects completed)/i],
  ['GPA / grades', /\bGPA\b/i],
  // the contact e-mail is joined in the browser only (decision D13); never whole in the build
  ['plain e-mail address', /y_altynbekov@kbtu\.kz|mailto:y_altynbekov/i]
];
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(html|js|css|txt|xml|json|svg)$/.test(e.name) || e.name === '.htaccess') files.push(p);
  }
})(dist);

let problems = 0;
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  // only check visible text of HTML, but whole content of other files
  const raw = text;
  const body = f.endsWith('.html') ? text.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ') : text;
  for (const [name, re] of rules) {
    if (f.endsWith('.js') && name.startsWith('template')) continue; // library code
    const m = (name === 'plain e-mail address' ? raw : body).match(re);
    if (m) {
      problems++;
      console.log(`✗ ${name}: ${path.relative(dist, f)} -> "${m[0]}"`);
    }
  }
}
console.log(problems ? `check-content: ${problems} problem(s) in ${files.length} files` : `check-content: OK (${files.length} files)`);
process.exit(problems ? 1 : 0);
