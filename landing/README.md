# Malla landing

Public site for Malla (court booking SaaS for sports centers in Colombia). Astro 7 + TypeScript (strict) + Tailwind CSS 4, deployed to Cloudflare. Spanish (es-CO) copy only, no prices, no analytics.

## Run

```bash
cd landing
npm install
cp .env.example .env      # optional, every variable has a default
npm run dev               # http://localhost:4321
npm run check             # astro check (types)
npm test                  # vitest: WhatsApp link and JSON-LD helpers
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
| `PUBLIC_INSTAGRAM_URL`, `PUBLIC_FACEBOOK_URL`, `PUBLIC_LINKEDIN_URL` | empty | Social icons in the footer. Empty shows "Próximamente". |

## How pages get data

- Every page is prerendered and the site does not call any API.
- Prices are never rendered.
- The only client JavaScript is a 3-line script that closes the mobile menu after a link click.

## Deploy to Cloudflare

`@astrojs/cloudflare` 15 targets **Workers with static assets** (Cloudflare Pages support was removed in the adapter 13). Connect the repository in the Cloudflare dashboard (Workers & Pages, Create, Import a repository):

- Root directory: `landing`
- Build command: `npm run build`
- Environment variables: the table above (plus `NODE_VERSION=22` if needed)

Or from a shell: `npm run build` and deploy the generated `.cloudflare/output` with the Cloudflare CLI. Then attach the custom domain and set `PUBLIC_SITE_URL` to it.

Note: `robots.txt` points at `/sitemap-index.xml`.

## Structure

- `src/pages`: routes. `src/layouts/base-layout.astro`: the only layout (meta, Open Graph, JSON-LD, fonts, header, footer).
- `src/components`: small Astro components (hero, journey, features, FAQ, footer...).
- `src/lib`: config and helpers (WhatsApp links, JSON-LD escaping). `src/data`: FAQ.
- `public/og.png`: placeholder social image. `public/favicon.svg` and `src/components/logo.astro`: placeholder logo (replace when the real one exists).
