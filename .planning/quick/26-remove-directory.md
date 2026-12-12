# Quick 26: remove the centers directory

Decision (user, 2026-12-12): the public directory of sports centers (quick 25) is dropped. The landing stays as it was, without the directory.

## What was removed
- Web: the "Perfil público" card in Settings with its state, repository, mapper, fakes and specs, the upload styles, the `UploadOutline` icon and four photo error messages. The `LeftOutline` and `RightOutline` icons stay registered because the calendar toolbars use them.
- API: public profile and photo entities, controllers, services, repositories, contracts, photo storage with SkiaSharp image processing, the public rate limit, the platform moderation filter, `Storage` and `App:LandingUrl` settings, tests and the demo seed. Migration `RemovePublicDirectory` drops `profile_photos` and `public_profiles`; `PublicDirectory` stays in history because a database may already have applied it.
- Landing: `/centros` pages, the centers sitemap, the API client, fixtures, directory components, the Centros links, the hero secondary button, the directory FAQ and the `PUBLIC_API_URL` and `PUBLIC_FIXTURE_FALLBACK` variables. Every page is prerendered now.

## Kept on purpose
- `App:PublicUrl` (used by payments), the demo `port` argument, the racy-test fixes in the Factus lookups, the Cloudflare adapter.

## Verification
API 105 passing (3 skipped), web 835 passing and build green, landing check, tests and build green, no pending model changes after the migration.
