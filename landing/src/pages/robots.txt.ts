import type { APIRoute } from 'astro';
import { siteUrl } from '@/lib/config';

export const GET: APIRoute = () =>
  new Response(
    `User-agent: *\nAllow: /\nDisallow: /centros/lista\nDisallow: /_server-islands/\n\nSitemap: ${siteUrl}/sitemap-index.xml\n`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
