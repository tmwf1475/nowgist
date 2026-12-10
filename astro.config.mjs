import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://nowgist.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
