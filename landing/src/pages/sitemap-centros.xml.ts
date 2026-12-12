import type { APIRoute } from 'astro';
import { api } from '@/lib/api';
import { siteUrl } from '@/lib/config';
import { directoryCacheHeaders } from '@/lib/directory';

export const prerender = false;

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export const GET: APIRoute = async () => {
  const [cities, centers] = await Promise.all([api.getCities(), api.listCenterLocations()]);
  const live = cities.source === 'api' && centers.source === 'api';
  const paths = live
    ? [
        ...cities.data.map((city) => `/centros/${city.citySlug}`),
        ...centers.data.map((center) => `/centros/${center.citySlug}/${center.slug}`),
      ]
    : [];
  const urls = paths.map((path) => `  <url><loc>${escapeXml(siteUrl + path)}</loc></url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      ...directoryCacheHeaders(live ? 'api' : 'unavailable'),
    },
  });
};
