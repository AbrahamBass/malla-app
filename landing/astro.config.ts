import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';

const env = { ...loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), ''), ...process.env };
const site = (env.PUBLIC_SITE_URL ?? 'https://malla.example').replace(/\/+$/, '');
const hiddenPages = ['/404', '/privacidad', '/terminos', '/centros/lista'];

export default defineConfig({
  site,
  trailingSlash: 'never',
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'always' },
  adapter: cloudflare({ imageService: 'passthrough' }),
  integrations: [
    sitemap({
      customPages: [`${site}/centros`],
      customSitemaps: [`${site}/sitemap-centros.xml`],
      filter: (page) => !hiddenPages.some((hidden) => new URL(page).pathname.replace(/\/$/, '') === hidden),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
