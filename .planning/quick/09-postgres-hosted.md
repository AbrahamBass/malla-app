# Quick 09: hosted PostgreSQL without Docker

Goal: run the API against a free hosted PostgreSQL (connection string from the user), no Docker.
- Connection string goes in `api/src/Sportta.Api/appsettings.Local.json` (gitignored) or `dotnet user-secrets`, never in git.
- `Database:MigrateOnStartup` applies migrations on start; verify the full flow (login, booking, cash) against it.
- Mongo logs already fall back to the `logs/` folder when Mongo is not reachable.
- Docker files stay for the VPS deploy only.
Status: waiting for the connection string.

Status: code done (appsettings.Local.json is loaded when present, git-ignored). The Supabase direct host has no IPv4, so the Session pooler string is needed.
