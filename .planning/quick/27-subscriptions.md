# Quick 27: subscriptions (trial, monthly QR payment, blocking, platform section)

Status: done (2026-12-12). API 207 tests passing (3 skipped), web 1406 tests passing and build green, checked in a browser against the demo API (trial, grace, blocked, paid, suspended, QR payment detected automatically, new business with forced password change, manual payment).

## Decisions (user, 2026-12-12)
- One plan, agent included. Launch price COP 129.900 per month, final price (invoicing is handled outside the system for now).
- Monthly billing only. No quarterly or yearly plans yet.
- No public signup. Only the platform owner (the user) creates businesses, from a platform section inside the same web app. The old `Platform:SignupKey` flow is gone.
- Trial: 15 days from the day the owner creates the business. Then a 5 day grace period to pay. After the grace period without payment the business is blocked.
- Every paid month also has 5 days of grace after it ends. Same rule, same blocked state.
- Paid month is chained to the due date: paying early loses no days, paying inside the grace gives no free days. Paying after the block starts a new month from the payment date. A paid month can only be renewed during its last 7 days (or after it ended), so nobody pays two months by accident; the first month can be paid at any time during an unpaid trial.
- Payment: dynamic QR from Factus Pay on the user's platform account, confirmed by webhook, with a manual payment registration (platform section) as backup.
- Blocked means: the web shows only the pay screen with a contact message, every other API call answers 402, and the WhatsApp agent stops creating bookings. Data is kept. Paying restores everything at once.
- Reminders: banner in the web only (days left, pay button). No WhatsApp or email messages.
- Open points accepted as proposed: existing businesses get 15 trial days from the migration (the owner can extend a trial to give a courtesy period); QR lifetime 24 hours; a new business starts with a temporary password that must be changed at the first sign in; blocked data is never deleted automatically; the landing page does not show the price.

## Model
Subscription access is computed from dates when a request arrives, never flipped by a nightly job. A job that fails or runs late cannot block or unblock anyone by mistake.

| Moment | Access |
| --- | --- |
| now < trial end or paid period end | Full access (`Trial` or `Paid`) |
| period end <= now < period end + 5 days | Full access with a banner (`Grace`) |
| now >= period end + 5 days | Blocked (`Blocked`, reason `Unpaid`) |
| owner suspends manually | Blocked until the owner reactivates (reason `Suspended`) |

Only manual states (`Suspended`, `Canceled`) are stored as a status. `SubscriptionAccess` rules live in `Models/SubscriptionEntities.cs` (`Subscription.AccessAt`, `NextPeriod`, `ApplyPayment`, `CanRenew`, `ExtendTrial`) and are covered on every boundary in `SubscriptionRulesTests`.

Tables: `subscriptions` (optimistic `version`), `subscription_invoices` (unique business+sequence, partial unique index so only one `Pending` invoice per business), `subscription_charges` (one per generated QR, unique reference), `subscription_events` (append-only history), `platform_admins`, plus `employees.must_change_password`. Migrations `Subscriptions`, `PlatformOwner`, `SubscriptionBilling`.

End of a period = billing anchor plus N calendar months in America/Bogota UTC-5, computed from the anchor each time, so a short month does not shift later dates.

## Payment idempotency
- One pending invoice per business (unique index). Asking for the QR again returns the same live charge. A new QR is created only after the previous one expired or failed, under the same invoice.
- Unique charge reference `SUB-<invoice>-<attempt>`.
- The webhook payload is never trusted. It only enqueues a `subscription.verify` job that asks Factus for the collection and checks status and amount. A watcher job re-checks every 3 minutes while the QR lives, and the "Ya pagué" button verifies on demand.
- Applying a payment changes the invoice `Pending -> Paid` and extends the subscription in one save guarded by `version`. The same notification ten times extends once. A concurrent update makes the job retry and find the work done.
- A second paid charge for an invoice already settled (for example a manual payment registered first, or an old QR paid after a newer one) is recorded as `duplicate_payment` and never extends again. A short payment is recorded as `short_payment` and not applied. The owner reviews both in the business detail.
- Manual payments need an `Idempotency-Key`, so a double click or retry does not register two months.
- Every rule is tested with a fake clock.

## Enforcement
- API: a middleware after authorization checks employee and agent requests. Blocked business -> 402 `SUBSCRIPTION_BLOCKED`. Always open: `/api/auth/*`, `/api/subscription/*`, `/health`, the anonymous Factus webhooks (a booking already paid by a player still settles). The platform role can only use `/api/platform/*` and `/api/auth/*`. An employee with a temporary password gets 403 `PASSWORD_CHANGE_REQUIRED` everywhere except `/api/auth/*`. A business with no subscription row is treated as blocked. The subscription is cached 60 seconds per business and the cache is cleared whenever a payment or manual change is applied.
- Agent: the same 402 with a stable code, so the n8n flow can answer "servicio no disponible por ahora".

## Configuration (never committed)
`Platform:Owner:Username` / `Platform:Owner:Password` create the platform owner when none exists. `Platform:Factus:Email` / `Password` / `WebhookKey` are the owner's own Factus Pay account; the Factus webhook URL is `https://API/api/webhooks/factus-platform?key=<WebhookKey>`. Optional `Subscription:MonthlyPrice` (129900) and `Subscription:QrLifetimeMinutes` (1440).

## Tasks
1. API domain and schema (done).
2. API platform owner, closed signup, forced password change (done).
3. API billing: invoices, charges, Factus QR, webhook, verify job, manual payments (done).
4. API enforcement: 402 gate, platform role confinement, password gate (done).
5. Web subscription: banner, `/subscription` page, blocked flow, change-password page (done).
6. Web platform section `/platform` (done).
7. Docs and cleanup (done). n8n answers 402 with the new `servicio_no_disponible` template.

## Pending from the user
- Real Factus account for the platform in `appsettings.Local.json` (`Platform:Factus:*`) and the webhook URL set in Factus.
- `Platform:Owner:Username/Password` for the real API; then restart it so migrations `Subscriptions`, `PlatformOwner` and `SubscriptionBilling` apply.
- Create the `servicio_no_disponible` template in Meta.
- Set `SUPPORT_WHATSAPP_NUMBER` in `web/src/app/core/support-contact.ts`.
- `api/src/Sportta.Api/appsettings.Local.example.json` is tracked and holds what looks like a real Supabase connection string: replace it with a placeholder and rotate that database password.
