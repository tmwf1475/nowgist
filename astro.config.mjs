import { copyFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';

// Astro only writes the root 404 as a bare 404.html; give /en/ its own for Cloudflare Pages.
const english404 = {
  name: 'english-404',
  hooks: {
    'astro:build:done': ({ dir }) => copyFile(new URL('en/404/index.html', dir), new URL('en/404.html', dir)),
  },
};

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://nowgist.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [english404],
});
