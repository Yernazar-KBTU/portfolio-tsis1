// Copies the self-hosted font files from Fontsource (OFL-1.1) into public/fonts/.
// Poppins: latin + latin-ext. Montserrat: cyrillic + cyrillic-ext (only fetched by browsers
// when Cyrillic text is on the page, via unicode-range; prepared for KZ/RU).
import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve('public/fonts');
fs.mkdirSync(out, { recursive: true });
const weights = [400, 500, 600, 700];
const sets = [
  ['poppins', ['latin', 'latin-ext']],
  ['montserrat', ['cyrillic', 'cyrillic-ext']]
];
let n = 0;
for (const [family, subsets] of sets) {
  for (const subset of subsets) {
    for (const w of weights) {
      const file = `${family}-${subset}-${w}-normal.woff2`;
      fs.copyFileSync(path.resolve(`node_modules/@fontsource/${family}/files/${file}`), path.join(out, file));
      n++;
    }
  }
}
console.log(`copy-fonts: ${n} files -> public/fonts/`);
