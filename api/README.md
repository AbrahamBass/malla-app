# Sportta API

.NET 10, PostgreSQL, MongoDB for logs.

## Layout (src/Sportta.Api)

| Folder | Content |
| --- | --- |
| Controllers | HTTP only |
| Services | Business rules |
| Repositories | Data access, one per main entity |
| Models | Entities |
| Contracts | Requests and responses |
| Data | DbContext, mappings, migrations |
| Infrastructure | Auth, tenancy, idempotency, jobs, logging, errors |

Courts is the reference slice.

## Run

With Docker: copy `.env.example` to `.env`, set both values, then `docker compose up --build`.
The compose MongoDB is published on port 27018.
On Linux, before the first run: `mkdir -p logs && sudo chown 1654 logs`.

Without Docker: PostgreSQL matching `appsettings.Development.json`, then `dotnet run --project src/Sportta.Api`.

## Accounts

- There is no public signup. The platform owner (created at startup from `Platform:Owner:Username` and `Platform:Owner:Password` when no owner exists) signs in at `POST /api/auth/login` and creates businesses with `POST /api/platform/businesses`. The response shows once the first administrator's temporary password and the agent token; the administrator must change that password at the first sign in (`POST /api/auth/password`).
- Every business starts with a 15 day trial plus 5 days of grace. The platform owner can extend the trial, suspend and reactivate a business under `/api/platform/businesses`.
- Subscription payments use the platform owner's own Factus Pay account, set in `appsettings.Local.json` (never committed): `Platform:Factus:Email`, `Platform:Factus:Password` and `Platform:Factus:WebhookKey` (any long random value). In Factus configure the webhook `https://YOUR_API/api/webhooks/factus-platform?key=<WebhookKey>`. `Subscription:MonthlyPrice` (default 129900) and `Subscription:QrLifetimeMinutes` (default 1440) are optional.
- A business pays its month with `POST /api/subscription/charge` (returns the QR; asking again returns the same live QR). Payment is confirmed by the webhook or by polling and applied once per invoice. The platform owner can register a payment by hand with `POST /api/platform/businesses/{id}/payments` (needs an `Idempotency-Key`).
- Staff send `Authorization: Bearer <token>` from `POST /api/auth/login`.
- The agent sends `X-Agent-Token`; it only reaches endpoints marked with the `Agent` policy.
- With Docker also set `OWNER_USERNAME` and `OWNER_PASSWORD` in `.env`.

## Test

`dotnet test`. Set `SPORTTA_TEST_DB` to a disposable PostgreSQL connection string to run the database tests.

## Conventions

- Tenant entities inherit `TenantEntity`; register them in `AppDbContext` with `ScopeToTenant`.
- Creating endpoints use `[Idempotent]`; clients send `Idempotency-Key`.
- Background work: implement `IJobHandler`, enqueue with `IJobQueue` before saving. Failures retry with backoff up to 6 attempts.
- Log ids only. Never log names, phones, emails, tokens or request bodies.
- Logs go to MongoDB; if it is unreachable they are kept in `logs/pending` and resent later.
