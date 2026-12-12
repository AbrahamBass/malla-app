# Quick 24: Malla landing page (Astro)

Decisions (user, 2026-12-12): brand **Malla**; own domain (name pending); family of Everest (https://everestintelligent.com.co/) with a sporty touch; main call to action is **WhatsApp**; no prices ("Contáctanos"); published on **Cloudflare Pages**; no analytics for now; directory included (see quick 25).

## Reference (captures in `.playwright-mcp/everest-*.png`, desktop and mobile)
- Tokens: navy `#00225f` (text and dark sections), blue `#0057d7` (accent, buttons, last line of headlines), deep `#00309f`, mint `#dceaff`, background `#fafbfc`, mist `#edeef2`, line `#dce3ed`, muted `#60708a`. Our app navy is `#001f61`, practically the same family.
- Font: Work Sans (400, 600). Large headings (about 64px, weight 600) with the closing line in blue.
- Layout: pill header with a dark "Contáctanos" button, generous whitespace, rounded cards with soft shadow, orbital diagram in the hero, a story-driven journey with UI mockups, a phone mockup showing the WhatsApp chat, dark closing section with one question and one button, dark footer.

## Stack
Astro (latest stable) + TypeScript, Tailwind CSS with the tokens above as CSS variables, Work Sans self-hosted, almost no client JavaScript (islands only for the directory search). New folder `landing/` in the monorepo. Marketing pages are static; directory pages are rendered on the Cloudflare edge with cache (`s-maxage` and stale-while-revalidate) calling the public API of quick 25.

## Sections
1. Header (pill, nav, WhatsApp button) and hero: "Llena tus canchas, no tus chats" + animated phone mockup of a booking chat.
2. Player journey: asks for a court, picks an hour, pays the QR (Bre-B), gets the reminder; mockups of the real app screens.
3. What it solves: 24/7 bookings on WhatsApp, QR payments with advance, cash register and reports, dynamic rates, reminders, multi-court.
4. Directory teaser: cities and featured centers.
5. How it starts (3 steps) and FAQ.
6. Closing: "¿Cuántas canchas quieres llenar?" with the WhatsApp button; footer with legal links (privacy policy and personal data treatment, Ley 1581), social links.

## Quality bar
Lighthouse mobile at least 95, LCP under 2 s, images AVIF/WebP with explicit sizes, fonts preloaded, sitemap, robots, canonical, Open Graph, JSON-LD (Organization; SportsActivityLocation for centers), `lang="es-CO"`, accessible contrast and keyboard navigation, `prefers-reduced-motion` respected.

## Open items (need the user)
WhatsApp number and prefilled message for sales; domain name; real product screenshots and logo for Malla (the app currently shows a cloud icon and "Cloud"); legal texts; final copy; initial cities and sports.
Status: planned, not built.

## Status
Done. `landing/` builds with Astro 7 and the Cloudflare adapter 15, which deploys to Workers with static assets (Cloudflare Pages is no longer the target of the adapter). Verified against a published center served by the demo API. Open items: domain, real WhatsApp number (`PUBLIC_WHATSAPP_NUMBER`), logo and screenshots, legal texts, production env (`PUBLIC_SITE_URL`, `PUBLIC_API_URL`, `PUBLIC_FIXTURE_FALLBACK=false`).
