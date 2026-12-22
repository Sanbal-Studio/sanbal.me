// @ts-check
import { writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

const site = 'https://sanbal.me';

export default defineConfig({
  site,
  integrations: [mdx(), {
    name: 'site-map',
    hooks: {
      'astro:build:done': async ({ pages, dir }) => {
        const urls = pages.map(({ pathname }) => new URL(pathname, site))
          .filter(url => url.pathname.endsWith('/') && url.pathname !== '/404/')
          .map(url => `  <url><loc>${url.href.replaceAll('&', '&amp;')}</loc></url>`).sort();
        await writeFile(new URL('sitemap.xml', dir),
          ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>', ''].join('\n'));
      },
    },
  }],
});
