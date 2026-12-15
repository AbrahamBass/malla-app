import type { APIRoute } from 'astro';
import { siteUrl } from '@/lib/config';
import { publicApi } from '@/lib/public-api';
import { buildSitemapXml } from '@/lib/sitemap';

export const prerender = false;

export const GET: APIRoute = async () => {
  const result = await publicApi.getSlugs({ instant: true });
  if (!result.ok) {
    // Crawlers retry a 503 later; an empty 200 sitemap would make them drop the URLs.
    return new Response('Sitemap temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '300', 'Cache-Control': 'no-store' },
    });
  }
  return new Response(buildSitemapXml(siteUrl, result.data), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=3600',
    },
  });
};
