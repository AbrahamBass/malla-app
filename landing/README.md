# Malla landing

Public site for Malla (court booking SaaS for sports centers in Colombia). Astro 7 + TypeScript (strict) + Tailwind CSS 4, deployed to Cloudflare. Spanish (es-CO) copy only, no analytics. Font: Plus Jakarta Sans (400, 600, 700, latin subset).

## Run

```bash
cd landing
npm install
cp .env.example .env      # optional, every variable has a default
npm run dev               # http://localhost:4321
npm run check             # astro check (types)
npm test                  # vitest: data layer, filters, pagination, listbox state machine, formatting
npm run build             # prerenders every page
npm run preview           # serves the build on the real workerd runtime
```

Node 22.23+ is required (Astro 7).

## Environment variables

All of them are read at build time (`PUBLIC_*` values are inlined), so set them in the Cloudflare build settings as well.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PUBLIC_SITE_URL` | `https://malla.example` | Canonical URLs, Open Graph, sitemap, JSON-LD. Set it to the real domain. |
| `PUBLIC_WHATSAPP_NUMBER` | `573000000000` | Sales WhatsApp (digits, country code first). Used by every "Escríbenos por WhatsApp" button (`https://wa.me/<number>?text=...`). |
| `PUBLIC_API_URL` | `http://localhost:8080` | Base URL of the Malla API. The directory calls its anonymous `/api/public/*` endpoints from the server (no CORS involved). |
| `PUBLIC_FIXTURE_FALLBACK` | `false` | `true` serves built-in fixture data (15 centers, 3 cities, picsum.photos images) instead of calling the API, with a short artificial delay so skeletons are visible. Never enable it in production. |
| `PUBLIC_FIXTURE_DELAY_MS` | `400` | Delay of the fixtures (0 to disable). |
| `PUBLIC_INSTAGRAM_URL`, `PUBLIC_FACEBOOK_URL`, `PUBLIC_LINKEDIN_URL` | empty | Social icons in the footer. Empty shows "Próximamente". |

## How pages get data

- Marketing pages (home, legal) are prerendered. The directory pages `/centros`, `/centros/<city>/<slug>` and `/sitemap-centros.xml` render on demand.
- **Shell first, data in islands.** Navigation never waits for the API: the page shell (layout, hero, search field) renders at once and the data areas are Astro server islands (`server:defer`) with skeleton fallbacks that have the same dimensions as the final content (no layout shift). The same applies to the "Centros destacados" teaser on the home page, which disappears if the API fails.
- `/centros` filters live in the URL (`?city=&sport=&q=&page=`). With JavaScript the controls swap the results through `/centros/lista` (an HTML fragment of the same component, never indexed) without reloading; without JavaScript the search is a plain GET form.
- The detail page tries the API for a short budget (300 ms). If the answer is already there (warm cache) it renders title, meta, Open Graph image and content inline, and answers a real 404 for unknown centers. Otherwise the content arrives through the island (a soft 404 then marks the page `noindex` from the island).
- Data layer: `src/lib/api.ts` (`createPublicApi`), `src/lib/public-api.ts` (shared instance). It validates payloads, maps errors (`not_found`, `rate_limited`, `bad_request`, `unavailable`, `invalid`), keeps a 60 s in-memory cache with request de-duplication and uses the Cloudflare Cache API (`caches.default`) when running in a Worker. The TTL follows the API's `Cache-Control: max-age`.
- Prices appear only on the directory pages (`Desde $X/h`, price per court per hour), never on the marketing pages.
- Links prefetch on hover (`prefetch` in `astro.config.ts`, production build).
- The custom listbox (city and sport) is a select-only combobox: behaviour in `src/lib/listbox.ts` (pure, unit-tested), DOM glue in `src/scripts/listbox-dom.ts`.
- Server islands need the adapter's build-time encryption key to stay the same between the build and the running Worker: deploy the build output as is (do not rebuild separately from the deployed bundle).

## Deploy to Cloudflare

`@astrojs/cloudflare` 15 targets **Workers with static assets** (Cloudflare Pages support was removed in the adapter 13). Connect the repository in the Cloudflare dashboard (Workers & Pages, Create, Import a repository):

- Root directory: `landing`
- Build command: `npm run build`
- Environment variables: the table above (plus `NODE_VERSION=22` if needed)

Or from a shell: `npm run build` and deploy the generated `.cloudflare/output` with the Cloudflare CLI. Then attach the custom domain and set `PUBLIC_SITE_URL` to it.

Note: `robots.txt` points at `/sitemap-index.xml`, which lists `sitemap-0.xml` (static pages plus `/centros`) and `sitemap-centros.xml` (every listed center, from `/api/public/slugs`; answers 503 while the API is down so crawlers retry).

## Structure

- `src/pages`: routes (`centros/` is the directory). `src/components/directory` and `src/components/center`: directory and detail UI. `src/scripts`: small client scripts (listbox, directory filters, lightbox). `src/layouts/base-layout.astro`: the only layout (meta, Open Graph, JSON-LD, fonts, header, footer).
- `src/components`: small Astro components (hero, journey, features, FAQ, footer...).
- `src/lib`: config and helpers (WhatsApp links, JSON-LD escaping). `src/data`: FAQ.
- `public/og.png`: placeholder social image. `public/favicon.svg` and `src/components/logo.astro`: placeholder logo (replace when the real one exists).
