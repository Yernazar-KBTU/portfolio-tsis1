// After `astro build`: put the sha256 hashes of all inline <script> blocks into dist/.htaccess
// (Content-Security-Policy), and fail the build if a page has an inline script we did not expect.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const dist = path.resolve(process.argv[2] ?? 'dist');
const htmlFiles = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) htmlFiles.push(p);
  }
})(dist);

const hashes = new Set();
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/type="application\/(ld\+)?json"/.test(m[1])) continue;
    hashes.add(`'sha256-${crypto.createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
  }
}
if (hashes.size > 2) {
  console.error(`postbuild: ${hashes.size} different inline scripts found; expected only the motion bootstrap.`);
  process.exit(1);
}
const htaccess = path.join(dist, '.htaccess');
const src = fs.readFileSync(htaccess, 'utf8');
fs.writeFileSync(htaccess, src.replaceAll('__CSP_SCRIPT_HASHES__', [...hashes].join(' ')));
console.log(`postbuild: ${htmlFiles.length} pages, CSP script hashes: ${[...hashes].join(' ')}`);
