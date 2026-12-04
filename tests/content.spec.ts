import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { distHtmlFiles } from './helpers';

// Static checks on the built HTML (dist/). Run `npm run build` first.
test.describe('T09 content truth and privacy', () => {
  const files = distHtmlFiles();
  test('build exists', () => expect(files.length).toBeGreaterThanOrEqual(4));

  const forbidden: [string, RegExp][] = [
    ['[FILL] placeholder', /\[FILL/i],
    ['lorem ipsum', /lorem ipsum/i],
    ['TODO', /\bTODO\b/],
    ['student ID', /\b\d{2}B\d{6}\b/i],
    ['phone number', /\+7[\s(-]*7\d{2}/],
    ['template numbers', /years of experience|projects completed|worldwide clients/i],
    ['template text', /Aaabad|Templyo|PixelForge|NajmAI/i],
    ['IELTS score', /IELTS\s*\d/i],
    ['GPA', /\bGPA\b/]
  ];
  for (const [name, re] of forbidden) {
    test(`no ${name} in any page`, () => {
      for (const f of files) {
        const text = fs.readFileSync(f, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
        expect(text.match(re)?.[0], `${name} in ${f}`).toBeUndefined();
      }
    });
  }

  test('the real numbers from about_me are present', () => {
    const home = fs.readFileSync('dist/en/index.html', 'utf8');
    for (const s of ['24', '4-hour', '25', '100', 'B2', '2024 – 2028']) expect(home).toContain(s);
  });
});
