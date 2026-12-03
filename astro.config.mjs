// @ts-check
import { defineConfig } from 'astro/config';

// Static build for InfinityFree (plain files + .htaccess, no Node server).
export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  compressHTML: true,
  devToolbar: { enabled: false },
  // Keep every script as a file (no inline modules) so the CSP needs only one hash.
  vite: { build: { assetsInlineLimit: 0 } }
});
