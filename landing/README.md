# Malla landing

Public site for Malla (court booking SaaS for sports centers in Colombia). Astro 7 + TypeScript (strict) + Tailwind CSS 4, deployed to Cloudflare. Spanish (es-CO) copy only, no prices, no analytics.

## Run

```bash
cd landing
npm install
cp .env.example .env      # optional, every variable has a default
npm run dev               # http://localhost:4321
npm run check             # astro check (types)
npm test                  # vitest: api client fallback, slug / WhatsApp / hours / srcset helpers
npm run build             # prerenders marketing pages, bundles the edge worker
npm run preview           # serves the build on the real workerd runtime
```

Node 22.23+ is required (Astro 7).

## Environment variables

All of them are read at build time (`PUBLIC_*` values are inlined), so set them in the Cloudflare build settings as well.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PUBLIC_SITE_URL` | `https://malla.example` | Canonical URLs, Open Graph, sitemap, JSON-LD. Set it to the real domain. |
| `PUBLIC_WHATSAPP_NUMBER` | `573000000000` | Sales WhatsApp (digits, country code first). Used by every "Escríbenos por WhatsApp" button (`https://wa.me/<number>?text=...`). |
| `PUBLIC_API_URL` | `http://localhost:8080` | Base URL of the Malla API (public endpoints only). |
| `PUBLIC_FIXTURE_FALLBACK` | `true` | When the API is unreachable, show fixture centers. Set `false` in production: the directory then shows "no disponible" (503, `no-store`) instead of fake data. |
| `PUBLIC_INSTAGRAM_URL`, `PUBLIC_FACEBOOK_URL`, `PUBLIC_LINKEDIN_URL` | empty | Social icons in the footer. Empty shows "Próximamente". |

## How pages get data

- `src/lib/api.ts` is a typed client for `GET /api/public/cities`, `/api/public/centers` and `/api/public/centers/{slug}` (contract in `.planning/quick/25-public-directory.md`; the API caps `pageSize` at 24).
- On network error, timeout (4 s), 5xx or an unexpected payload it returns `src/data/fixtures.ts` (4 cities, 8 centers with inline SVG placeholder photos) and flags the result `source: 'fixtures'`. A 404 for a center is a real 404. Pages with fixtures data are `noindex` and are left out of `/sitemap-centros.xml`.
- `/` and the legal pages are prerendered. The home teaser is fetched at build time: rebuild (or trigger a deploy hook on a schedule) to refresh it.
- `/centros`, `/centros/[city]`, `/centros/[city]/[slug]` and `/sitemap-centros.xml` are server-rendered (`prerender = false`) and send `Cache-Control: public, max-age=60, s-maxage=300, stale-while-revalidate=600`. Search, city and sport filters are a plain GET form (works without JavaScript); `/centros?city=x` redirects to `/centros/x`.
- Prices are never rendered (the API sends `priceFrom` and `pricePerHour`, the landing ignores them).
- The only client JavaScript is a 3-line script that closes the mobile menu after a link click.

## Deploy to Cloudflare

`@astrojs/cloudflare` 15 targets **Workers with static assets** (Cloudflare Pages support was removed in the adapter 13). Connect the repository in the Cloudflare dashboard (Workers & Pages, Create, Import a repository):

- Root directory: `landing`
- Build command: `npm run build`
- Environment variables: the table above (plus `NODE_VERSION=22` if needed)

Or from a shell: `npm run build` and deploy the generated `.cloudflare/output` with the Cloudflare CLI. Then attach the custom domain and set `PUBLIC_SITE_URL` to it.

Notes:
- `s-maxage` is only honored by Cloudflare's cache when the zone caches the route (a Cache Rule on the custom domain "Eligible for cache", or the Cache API). It does nothing on `*.workers.dev`.
- `robots.txt` points at `/sitemap-index.xml`, which lists the static sitemap and `/sitemap-centros.xml`.

## Structure

- `src/pages`: routes. `src/layouts/base-layout.astro`: the only layout (meta, Open Graph, JSON-LD, fonts, header, footer).
- `src/components`: small Astro components (hero, journey, features, directory view, center card, gallery, pagination...).
- `src/lib`: api client, config, helpers (slug, WhatsApp links, hours, srcset). `src/data`: fixtures and FAQ.
- `public/og.png`: placeholder social image. `public/favicon.svg` and `src/components/logo.astro`: placeholder logo (replace when the real one exists).
