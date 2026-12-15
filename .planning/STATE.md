# State

| Quick task | Date | Status |
| --- | --- | --- |
| 01 API base | 2026-12-02 | Done, PostgreSQL verification pending |
| 02 Auth and agent token | 2026-12-02 | Done, PostgreSQL verification pending |
| 03 Settings, availability, rates | 2026-12-02 | Done, PostgreSQL verification pending |
| 04 Calendar and bookings | 2026-12-02 | Done, PostgreSQL verification pending |
| 05 Cash report | 2026-12-02 | Done, PostgreSQL verification pending |
| 06 Factus Pay and agent | 2026-12-02 | Done, Factus and PostgreSQL verification pending |
| 07 Time limits, bundle, deploy | 2026-12-02 | Done, never run on Docker |
| 08 Attendance and cash paging | 2026-12-02 | Done, PostgreSQL verification pending |
| 09 Hosted PostgreSQL without Docker | 2026-12-11 | Code done, waiting for the Supabase pooler connection string (direct host is IPv6 only) |
| 10 Page motion and skeletons | 2026-12-11 | Done, specs pass, not yet checked visually |
| 11 12-hour hour labels | 2026-12-11 | Done |
| 12 Confirm dialogs | 2026-12-11 | Done, not yet checked visually |
| 13 Customer search and new booking dialog | 2026-12-11 | Done (API + UI), PostgreSQL verification pending |
| 14 Booking payments, finishing and status look | 2026-12-11 | Done (API + UI), Factus credentials and PostgreSQL verification pending |
| 15 Confirm dialog in the booking modal style | 2026-12-11 | Done |
| 16 Restore original status legend | 2026-12-11 | Done |
| 17 SDK pin matches installed SDKs | 2026-12-11 | Done |
| 18 Factus charge errors and minimum amount | 2026-12-12 | Done (minimum corrected by quick 20) |
| 19 Logs, audit trail and traceability | 2026-12-12 | Done (API only), PostgreSQL migration AuditTrail applied on next start |
| 20 Factus minimum back to 1.000 (per official docs) | 2026-12-12 | Done |
| 21 Factus minimum 10.000 (confirmed by sandbox answer) | 2026-12-12 | Done |
| 22 n8n WhatsApp agent flow redesign | 2026-12-12 | Done, not yet imported into a live n8n |
| 23 Outgoing webhook on settled payment | 2026-12-12 | Done, migration AgentWebhook applies on next start |
| 24 Malla landing page (Astro, Cloudflare Workers) | 2026-12-12 | Done (directory pages removed in 26) |
| 25 Public directory of sports centers | 2026-12-12 | Done, then removed in 26 |
| 26 Remove the centers directory (API, Settings card, landing pages) | 2026-12-12 | Done, migration RemovePublicDirectory applies on next start |
| 27 Subscriptions (trial, monthly QR payment, blocking, platform section) | 2026-12-12 | Done, migrations Subscriptions, PlatformOwner and SubscriptionBilling apply on next start; needs platform Factus credentials and owner user |
| 28 Courts in the landing (directory v2) and Plus Jakarta Sans | 2026-12-14 | Done, migrations Images and PublicProfile apply on next start; needs ImageKit keys |
| 29 Padel classes with instructors (web and WhatsApp) | 2026-12-14 | Done, migration Classes applies on next start; Meta must approve 6 new templates and the 4-button menu; n8n flow not yet imported into a live n8n |

Next: run the API against the hosted PostgreSQL (needs the Supabase Session pooler string), then verify quick 09-14 against it and the Factus sandbox (credentials go in Settings, not in code).
Pending from user: Supabase Session pooler connection string, Factus Pay sandbox credentials, n8n agent flow.
