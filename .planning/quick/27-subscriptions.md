# Quick 27: subscriptions (plan only, nothing executed)

Status: planned 2026-12-12. Code starts after the user confirms the open points at the end.

## Decisions (user, 2026-12-12)
- One plan, agent included. Launch price COP 129.900 per month, final price (invoicing is handled outside the system for now).
- Monthly billing only. No quarterly or yearly plans yet.
- No public signup. Only the platform owner (the user) creates businesses, from a platform section inside the same web app. The current `Platform:SignupKey` flow is removed.
- Trial: 15 days from the day the owner creates the business. Then a 5 day grace period to pay. After the grace period without payment the business is blocked.
- Every paid month also has 5 days of grace after it ends. Same rule, same blocked state.
- Paid month is chained to the due date: paying early loses no days, paying inside the grace gives no free days. Paying after the block starts a new month from the payment date.
- Payment: dynamic QR from Factus Pay on the user's platform account, confirmed by webhook, with a manual payment registration (platform section) as backup.
- Blocked means: the web shows only the pay screen with a contact message, every other API call is refused, and the WhatsApp agent stops creating bookings. Data is kept. Paying restores everything at once.
- Reminders: banner in the web only (days left, pay button). No WhatsApp or email messages.

## Model
Subscription access is computed from dates when a request arrives, never flipped by a nightly job. A job that fails or runs late cannot block or unblock anyone by mistake.

| Moment | Access |
| --- | --- |
| now < trial end or paid period end | Full access (`trial` or `active`) |
| period end <= now < period end + 5 days | Full access with a red banner (`grace`) |
| now >= period end + 5 days | Blocked (`blocked`) |
| owner suspends manually | Blocked until the owner reactivates (`suspended`) |

Only manual states (`suspended`, `canceled`) are stored as a status. `trial`, `active`, `grace` and `blocked` are derived by one pure function `SubscriptionAccess.Evaluate(subscription, now)`, tested on every boundary.

Tables (system level, no tenant filter, like `businesses`):
- `subscriptions`: `business_id` unique, `status` (manual only), `trial_ends_at`, `current_period_end`, `billing_anchor`, `periods_paid`, `monthly_price` (snapshot, so raising the price later keeps early customers), `row_version`.
- `subscription_invoices`: one per period. Unique `(business_id, period_number)`. `amount`, `status` (`pending`, `paid`, `void`), `period_start`, `period_end` (set when it is paid, because the start depends on the payment date), `paid_at`, `method` (`factus`, `manual`), `registered_by`.
- `subscription_charges`: each QR generated for an invoice. Unique `reference`, `qr`, `expires_at`, `status`. A new QR after expiry is a new charge of the same invoice, so the invoice stays one.
- `subscription_events`: append-only history (trial started, QR generated, payment applied, manual payment, extension, suspended, reactivated, duplicate payment flagged).
- `platform_admins`: separate table for the platform owner (no `business_id`), own login, role claim `platform`. Bootstrapped on startup from environment variables only when the table is empty, never from a committed file.

End of period = `billing_anchor` plus N calendar months in America/Bogota, computed from the anchor each time (no day drift after short months like February).

## Payment idempotency
- One invoice per business and period (unique index), so asking for the QR twice returns the same invoice and the same live charge. Endpoint also accepts the existing `Idempotency-Key` header.
- Unique `reference` per charge (`SUB-<invoice>-<attempt>`).
- The webhook payload is never trusted. It only enqueues a `subscription.verify` job that asks Factus for the collection, checks it is paid and the amount is at least the price. Same pattern as booking payments.
- A watcher job re-checks pending charges while the QR is alive (webhooks can be lost), and the pay screen has a "Ya pagué" button that triggers a verification.
- Applying a payment changes the invoice `pending -> paid` and extends the subscription in one transaction, guarded by `row_version`. Receiving the same notification ten times extends the subscription once. Extension is derived from the invoice, so a retry computes the same result.
- A second paid charge for an invoice already paid is recorded as a duplicate in `subscription_events` and flagged for the owner to refund by hand. It never extends twice.
- A charge that is paid after its QR expired but while the invoice is still pending is accepted.
- All times come from `TimeProvider`, so every rule is tested with a fake clock.

## Enforcement
- API: one authorization step after authentication, for employee tokens and for the agent token. Blocked business gets `402` with code `SUBSCRIPTION_BLOCKED`. Allowed while blocked: login, `/api/auth/me`, `/api/subscription/*`, and the Factus webhooks (a booking already paid by a player still settles). The decision is cached for 60 seconds per business and cleared when a payment is applied.
- Login and `/api/auth/me` return the access state and days left, so the web shows banner and blocked screen without extra calls.
- Agent: `402` with a stable code, so the n8n flow answers "servicio no disponible por ahora" instead of failing.
- Web: interceptor sends any `402` to `/subscription`. The shell shows the banner on `trial` (last 5 days), `grace` and `past`. Receptionists see only the contact message, never the QR.
- Platform endpoints bypass the tenant filter the same way sign in does, and only accept the `platform` role.

## Tasks (one commit each, in this order)
1. **API domain and schema.** Entities, `SubscriptionAccess` pure rules with boundary tests, migration, backfill. Existing businesses get a trial of 15 days from the migration day.
2. **API platform owner.** `platform_admins`, bootstrap, platform login, `POST /api/platform/businesses` (creates business, first admin with a temporary password, trial, agent token; replaces public signup and removes `Platform:SignupKey` and the `X-Platform-Key` header), list businesses, extend trial, suspend and reactivate.
3. **API billing.** Platform Factus credentials (secrets, not appsettings), invoice and charge creation, platform webhook, verify job, watcher, settlement, manual payment registration, duplicate handling. Tests against the fake Factus client, including repeated webhooks and short payments.
4. **API enforcement.** Access step for employees and agent, cache, `402` contract, state in login and `me`, `/api/subscription/*` for the business admin.
5. **Web subscription.** State, banner, `/subscription` page (status, QR, history, "Ya pagué"), blocked screen, `402` interceptor. Specs for each state.
6. **Web platform section.** `/plataforma` behind a platform guard: businesses with state and days left, create business, invoices, manual payment, extend, suspend.
7. **Docs and cleanup.** Update web `SPEC.md`, `.planning/STATE.md`, the landing note (WhatsApp stays the only entry point), n8n note for the `402` answer.

## Open points to confirm before task 1
- Existing businesses: trial of 15 days from the migration, or a permanent courtesy status for your own test businesses.
- QR lifetime: proposed 24 hours, regenerated on demand.
- Temporary password given to a new business: proposed forced change at first login.
- Data of a business blocked for a long time: proposed to keep it forever, nothing is deleted automatically.
- Whether to show the price on the landing page (today the landing only has the WhatsApp button).
