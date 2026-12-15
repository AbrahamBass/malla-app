# Quick 28 API contract (courts in the landing)

All JSON camelCase. Errors are ProblemDetails `{status, title, code, correlationId}` (409 `PROFILE_INCOMPLETE` also carries `missing: string[]`).
`Image = { id, position, url400, url800, url1600 }` (absolute public URLs; use `srcset`).

## Staff endpoints (Admin role, JWT)
- `GET /api/public-profile` -> `{ slug, city, address, description, whatsapp, isPublished, hiddenByPlatform, publicUrl: string|null, canPublish: boolean, missing: string[], centerPhotos: Image[], courts: [{ courtId, name, category, showOnLanding, photos: Image[] }] }`. `missing` are Spanish sentences explaining what blocks publishing (for example "Agrega una foto a la cancha Cancha 1."). `publicUrl` is null until published.
- `PUT /api/public-profile` body `{ city, address, description, whatsapp, isPublished }` -> same shape as GET. Strings may be empty while `isPublished` is false. Publishing with missing data answers 409 `PROFILE_INCOMPLETE` with `missing`. Limits: city 80, address 200, description 20 to 1000 characters when publishing, whatsapp digits with country code (10 to 15 digits).
- `PUT /api/public-profile/courts/{courtId}` body `{ showOnLanding: boolean }` -> same shape as GET.
- `POST /api/images` multipart/form-data: `file` (JPEG, PNG or WebP, max 5 MB, max 4000 px), `ownerType` (`court` or `center`), `ownerId` (court id, omitted for `center`) -> 201 `Image`. Errors: 400 `IMAGE_INVALID`, 400 `IMAGE_TOO_LARGE`, 409 `IMAGE_LIMIT` (court up to 5, center up to 6), 503 `IMAGE_STORE_UNAVAILABLE`.
- `DELETE /api/images/{id}` -> 204.
- `PUT /api/images/order` body `{ ownerType, ownerId?, ids: string[] }` (all ids of that owner, in the new order) -> 204.

## Platform owner endpoints (Platform role)
- `PlatformBusinessResponse` gains `listing: 'NotPublished' | 'Published' | 'Hidden'`.
- `POST /api/platform/businesses/{id}/hide-listing` and `/show-listing` (no body) -> business detail (same as the other platform actions). `Hidden` means the platform owner hid it; the center cannot undo it.

## Public endpoints (anonymous, no token, CORS for the landing origin)
All answer `Cache-Control: public, max-age=60, stale-while-revalidate=300` and are rate limited (429).
- `GET /api/public/centers?city=<citySlug>&sport=<sportKey>&q=<text>&page=1&pageSize=12` -> `{ items: [{ slug, name, city, citySlug, address, sports: [{ key, label }], priceFrom: number|null, courtCount, cover: { url400, url800 }|null }], total }`. pageSize 1 to 24. Only listable centers appear (published, not hidden, subscription not blocked, at least one shown court with a photo).
- `GET /api/public/centers/{citySlug}/{slug}` -> `{ slug, name, city, citySlug, address, description, sports: [{ key, label }], whatsapp, whatsappUrl, mapsUrl, photos: [{ url400, url800, url1600 }], courts: [{ name, category, pricePerHour, photos: [{ url400, url800, url1600 }] }], hours: [{ weekday: 'monday'..'sunday', opensAt: 'HH:mm', closesAt: 'HH:mm' }] }`; 404 when not listable. `whatsappUrl` is `https://wa.me/<digits>?text=<prefilled message>`; `mapsUrl` is a Google Maps search link built from address and city.
- `GET /api/public/filters` -> `{ cities: [{ city, citySlug, centers }], sports: [{ key, label, centers }] }` (only listable centers are counted).
- `GET /api/public/slugs` -> `[{ citySlug, slug, updatedAt }]` for the sitemap.
