// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://applets.erikskopp.de',
  integrations: [sitemap()],
  build: { format: 'directory' },
  trailingSlash: 'always',
});
