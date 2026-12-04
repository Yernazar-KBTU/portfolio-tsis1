import fs from 'node:fs';
import path from 'node:path';

export const HOME = '/en/';
export const PRIVACY = '/en/privacy/';
export const SECTION_IDS = ['top', 'about', 'teaching', 'projects', 'education', 'subjects', 'skills', 'beyond', 'milestones', 'contact'];
/** Base URL of the build with a fake Web3Forms key (local runs only; empty = form tests are skipped). */
export const FORM_BASE = process.env.FORM_BASE_URL ?? (process.env.BASE_URL ? '' : 'http://localhost:4323');
export const PLAIN_EMAIL = 'y_altynbekov@kbtu.kz';
export const WIDTHS = [320, 360, 390, 768, 1024, 1280, 1440];

/** All HTML files of the local build (dist/), for static content checks. */
export function distHtmlFiles(dir = path.resolve('dist')): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...distHtmlFiles(p));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

/** Flatten an object into dotted key paths (arrays use the index). */
export function flattenKeys(obj: unknown, prefix = ''): string[] {
  if (obj === null || typeof obj !== 'object') return [prefix];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) => flattenKeys(v, prefix ? `${prefix}.${k}` : k));
}
