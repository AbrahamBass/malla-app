import type { SlugEntry } from './types';

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildSitemapXml(siteUrl: string, entries: SlugEntry[]): string {
  const urls = entries
    .map((entry) => {
      const loc = `${siteUrl}/centros/${encodeURIComponent(entry.citySlug)}/${encodeURIComponent(entry.slug)}`;
      const lastmod = Number.isNaN(Date.parse(entry.updatedAt)) ? '' : `<lastmod>${new Date(entry.updatedAt).toISOString()}</lastmod>`;
      return `  <url><loc>${xmlEscape(loc)}</loc>${lastmod}</url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
