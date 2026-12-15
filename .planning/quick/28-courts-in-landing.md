# Quick 28: courts in the landing (directory v2) and Plus Jakarta Sans

Status: done 2026-12-14 (API 320 tests passing, web 1573, landing 80 plus check and build; checked in the browser against the demo API with fake photos). Contract in `28-contract.md`. Replaces the directory removed in quick 26 (the user wants it back with a different design). Git history (`41eb48f`, `b73c123`, `cdcd6d7`) holds the first version: reuse the API, slug and moderation ideas, not the UI.

## Decisions (user, 2026-12-14)
- A visitor can see a center and open WhatsApp with the message ready. Booking stays in the WhatsApp agent. No booking, payment or accounts on the web.
- Each center decides to publish ("Mostrar mi centro"). At least one photo per published court is required. The platform owner can hide any center from `/platform`.
- Landing font: Plus Jakarta Sans (400, 600, 700). Brand colors unchanged.
- Photos are not stored in the database or on the API server: an economical image service (see below).

## What went wrong in v1 and how v2 fixes it
| Problem | Cause | Fix |
| --- | --- | --- |
| Opening a page felt frozen | pages were rendered on the server after waiting for the API | the page shell renders at once; the list/grid is an Astro server island (`server:defer`) with a skeleton fallback, so navigation never waits for data. Public API answers carry `Cache-Control: public, max-age=60, stale-while-revalidate=300` and the Worker caches them at the edge. Links prefetch on hover |
| Inputs too big and native | browser default `<select>`, tall fields | own compact controls: 36 px high, 14 px text, a custom listbox for city and sport (keyboard and screen reader support: arrows, Enter, Esc, `aria-activedescendant`), search field with clear button, filter chips for sport. No UI library |
| Slow images | full-size uploads | image service delivers resized/WebP variants by URL (`tr=w-480`), `loading="lazy"`, fixed aspect boxes (no layout shift) |

## Scope
In: public pages `/centros` (list with search, city, sport filters, pagination), `/centros/<city>/<slug>` (center card: gallery, courts with category, price from, hours of the week, WhatsApp button, map link if the center gives an address), sitemap, `Settings` card to publish, court photos, center description, address, city, WhatsApp number of the agent, platform owner hide switch, rate limit and caching on the public API.
Out: online booking, reviews, maps embeds, center accounts on the landing, price per hour calendar, video, instructors (quick 29 adds instructors to the center card later).

## Image service
Recommendation: ImageKit free plan (about 20 GB storage and 20 GB bandwidth per month, resizing by URL, no card; figures from third-party pages, verify before relying). Cloudinary is the alternative (credit-based, harder to predict). Cloudflare R2 stores files cheaply but does not resize and asks for a card. The API only knows a port `IImageStore` (`UploadAsync`, `DeleteAsync`, `UrlFor(file, width)`), so changing provider later touches one class.
- The web sends the file to our API (multipart, JPEG/PNG/WebP, max 5 MB, magic-byte check, max 4000 px); the API validates and uploads to ImageKit with the private key (`Images:PrivateKey` in `appsettings.Local.json`, never in the browser). Keys and ids stored in a `media` table: business, owner (court, center or instructor), file id, url, width, height, position, created at.
- Delivered images are public URLs. Meta can fetch the same URL for WhatsApp images (quick 29).
- Deleting a court, photo or business deletes the remote file. A cleanup job removes orphans.
- If the provider is down the upload fails with a clear message and nothing half-saved.

## Data and API
- `public_profiles` (one per business): slug, city, address, description, sport list, whatsapp number, is_published, hidden_by_platform, updated at. Published only if at least one court is active and every published court has a photo.
- Court gets `show_on_landing` and ordered photos (max 5).
- `GET /api/public/centers?city=&sport=&q=&page=` and `GET /api/public/centers/{city}/{slug}`; cities and sports facets endpoint. No personal data, no employee data, no prices other than "desde".
- Settings → "Mi centro en la web": toggle, city, address, description, sports, WhatsApp number, photos with drag to reorder, live preview link. Validation errors explain exactly what is missing to publish.
- `/platform` detail gets "Ocultar de la web" / "Mostrar".
- WhatsApp link: `https://wa.me/<number>?text=<Hola, quiero reservar en {center}>`.

## Tasks
1. Image store: port, ImageKit implementation, `media` table and upload/delete endpoints, tests with a fake store.
2. Public profile and court photos: tables, rules, publish checks, platform hide, Settings card and court photo UI in the web app, tests.
3. Public read API with caching headers and rate limit, tests.
4. Landing: font swap, skeletons, custom controls, list and center pages with server islands, sitemap, tests, browser check at 375, 768 and 1280 px.
5. Docs and state.

## Open points
- ImageKit account and keys (user).
- Real landing domain and agent WhatsApp number per center (collected in Settings).
- Whether to prerender the `/centros` list at build with periodic rebuilds for better SEO (server islands load the grid after the first paint; crawlers that do not run JavaScript will not see it). Decide after measuring.

## Result and notes
- Settings card "Mi centro en la web", court and center photo galleries, platform hide/show, public API (cached 60 s, rate limited, listable only if published, not hidden, subscription not blocked and at least one shown court with a photo), landing `/centros` and detail with server islands and skeletons, own compact listboxes, Plus Jakarta Sans.
- Pending from the user: ImageKit account and keys (`Images:ImageKit:PrivateKey` and `Images:ImageKit:UrlEndpoint` in `appsettings.Local.json`), `App:LandingUrl` and `Cors:Origins` for the real landing domain, deploy the landing build output as is (server island key is generated at build time).
- Known limits: the detail page head is generic when the API is cold and slower than 300 ms (island fixes the title); listboxes need JavaScript; Cloudflare runtime and Cache API not tested outside unit tests.
