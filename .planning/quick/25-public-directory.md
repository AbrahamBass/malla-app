# Quick 25: public directory of sports centers

Decisions (user, 2026-12-12): each business loads and edits its own public profile, we approve before publishing; photos in **Supabase Storage**; v1 = list by city, center page, search and filters (city, sport), "Reservar" button that opens the center's WhatsApp with a prefilled message; location as a Google Maps link; reviews later.

## Data (per business, opt-in)
Public profile on the business: `slug` (unique), city, department, address, latitude and longitude, description, sports, public WhatsApp number, cover and photos, `listing status` (draft, pending review, published, rejected) and the rejection reason. Nothing is public until the business turns the listing on and we approve it. Only these fields are exposed; the business id and customer data never leave the API.

## API
- Business admin (JWT, Admin): `GET/PUT /api/public-profile`, photo upload and removal, `POST /api/public-profile/submit` (sends it for review).
- Platform (platform key like signup): list pending profiles, approve, reject with a reason, unpublish.
- Public (anonymous, rate limited, cacheable): `GET /api/public/cities`, `GET /api/public/centers` (query entity: city, sport, search text, page, page size) and `GET /api/public/centers/{slug}` with courts (name, category, price from) and hours summary.
- Pagination and filters go through a query entity like `CashQuery` and `CustomerQuery`; audit events for status changes; tests for tenant isolation (a draft never appears in the public endpoints).

## Photos
Upload through the API (type and size validation: jpeg, png, webp, up to 5 MB, up to 8 per center), the API stores the original and generated sizes (about 400, 800 and 1600 px wide in WebP) in a public Supabase Storage bucket; only paths are stored in the database. Serving transformations from Supabase needs a paid plan, so sizes are generated at upload.

## Web (Malla app)
New "Perfil público" card/page in Settings: city, address, description, sports, WhatsApp, photos (upload, reorder, delete), status badge, "Enviar a revisión" and "Mostrar en el directorio" switch.

## Moderation
v1: platform endpoints plus a minimal internal page or script to approve or reject; decide later whether a proper admin screen is worth it.

## Landing side (quick 24)
Pages `/centros`, `/centros/{ciudad}` and `/centros/{ciudad}/{slug}` with search and filters, JSON-LD and sitemap generated from the public API.

## Open items
Who on our side moderates; initial cities; list of sports; whether "precio desde" is shown; retention of rejected photos.
Status: API done (`41eb48f`); web card and landing pages in progress.

## API contract (agreed before building)
Business admin (JWT, Admin), camelCase JSON:
- `GET /api/public-profile` -> `{ slug, city, department, address, latitude, longitude, description, sports: string[], whatsapp, isListed, status: 'draft'|'pendingReview'|'published'|'rejected', rejectionReason, photos: [{ id, position, url400, url800, url1600 }], publicUrl, canSubmit, missing: string[] }` (`missing` uses `city`, `address`, `description`, `whatsapp`, `sport`, `photo`).
- `PUT /api/public-profile` `{ city, department?, address, latitude?, longitude?, description, sports (1 to 6), whatsapp (10 to 15 digits), isListed }` -> profile. Editing a published profile keeps it published; the first publication needs approval.
- `POST /api/public-profile/submit` -> profile in `pendingReview` (409 `PROFILE_INCOMPLETE` when something is missing).
- `POST /api/public-profile/photos` multipart field `file` (jpeg, png or webp, up to 5 MB, up to 8 photos) -> photo; errors `INVALID_IMAGE`, `PHOTO_TOO_LARGE`, `PHOTO_LIMIT`.
- `DELETE /api/public-profile/photos/{id}`; `PUT /api/public-profile/photos/order` `{ ids: string[] }` (first is the cover).
Platform (header `X-Platform-Key`): `GET /api/platform/profiles?status=&page=&pageSize=`, `POST /api/platform/profiles/{id}/approve`, `POST .../reject` `{ reason }`, `POST .../unpublish`.
Public (anonymous, cached): `GET /api/public/cities` -> `[{ city, citySlug, centers }]`; `GET /api/public/centers?city=&sport=&q=&page=&pageSize=` -> `{ items: [{ slug, name, city, citySlug, address, sports, priceFrom, courtCount, cover: { url400, url800 } | null }], total }`; `GET /api/public/centers/{slug}` -> center with `description`, `latitude`, `longitude`, `mapsUrl`, `whatsapp`, `whatsappUrl`, `photos`, `courts: [{ name, category, pricePerHour }]`, `hours: [{ weekday, opensAt, closesAt }]` (404 unless published and listed).
Storage: `Storage:Provider` `supabase` (bucket `centers`, public read) or `local` (development), keys in `appsettings.Local.json`.

## Photo storage
`Storage:Provider` is `local` by default: photos are written to `api/src/Sportta.Api/uploads/centers/` and served by the API under `/uploads`, so nothing else is needed to develop or test (Supabase Storage is not required). For production the options are a persistent Docker volume mounted on `uploads/` (simplest on the VPS, cached by Cloudflare in front) or an object store; Supabase Storage below is optional and was not available on the user's free plan.

## Photo storage setup (Supabase, optional)
1. Supabase dashboard, Storage, New bucket named `centers`, marked **public**.
2. Project Settings, API, copy the Project URL and the `service_role` key (never in the browser or in git).
3. Put them in `api/src/Sportta.Api/appsettings.Local.json` under `Storage` (see `appsettings.Local.example.json`) with `Provider` `supabase`; without that the API stores photos in a local `uploads/` folder (development) and serves them under `/uploads`.
4. Set `App:LandingUrl` to the public landing address so `publicUrl` in the profile points to the right page.
5. Platform moderation uses the same key as signup: header `X-Platform-Key`.
