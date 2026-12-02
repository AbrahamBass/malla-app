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

- `POST /api/auth/signup` with header `X-Platform-Key` (setting `Platform:SignupKey`) creates a business, its administrator and the agent token.
- Staff send `Authorization: Bearer <token>` from `POST /api/auth/login`.
- The agent sends `X-Agent-Token`; it only reaches endpoints marked with the `Agent` policy.
- With Docker also set `SIGNUP_KEY` in `.env`.

## Test

`dotnet test`. Set `SPORTTA_TEST_DB` to a disposable PostgreSQL connection string to run the database tests.

## Conventions

- Tenant entities inherit `TenantEntity`; register them in `AppDbContext` with `ScopeToTenant`.
- Creating endpoints use `[Idempotent]`; clients send `Idempotency-Key`.
- Background work: implement `IJobHandler`, enqueue with `IJobQueue` before saving. Failures retry with backoff up to 6 attempts.
- Log ids only. Never log names, phones, emails, tokens or request bodies.
- Logs go to MongoDB; if it is unreachable they are kept in `logs/pending` and resent later.
