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
Status: planned, not built.
