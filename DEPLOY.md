# Deploy on a VPS

One host serves the view and the API under the same domain, with HTTPS from Caddy.

## Requirements

- A Linux VPS with Docker and the compose plugin, ports 80 and 443 open.
- A domain whose DNS record points to the VPS.

## First run

```bash
cp .env.example .env
openssl rand -base64 32
```

Fill `.env`: `ENCRYPTION_KEY` takes the output above; use long random values for the other secrets.

```bash
mkdir -p logs && sudo chown 1654 logs
docker compose -f docker-compose.prod.yml up -d --build
curl https://YOUR_DOMAIN/health
```

## Create the first business

```bash
set -a; . ./.env; set +a
read -rsp "Admin password: " ADMIN_PASSWORD; echo
curl -sS https://$DOMAIN/api/auth/signup \
  -H "X-Platform-Key: $SIGNUP_KEY" -H "Content-Type: application/json" \
  -d "{\"businessName\":\"My club\",\"fullName\":\"Owner\",\"username\":\"owner\",\"password\":\"$ADMIN_PASSWORD\"}"
```

The response shows the agent token once. Then sign in at `https://YOUR_DOMAIN`, create courts and set availability.

## Backups

```bash
docker compose -f docker-compose.prod.yml exec -T postgres pg_dump -U sportta -Fc sportta > backup-$(date +%F).dump
```

Keep a copy of `.env` outside the server. Without `ENCRYPTION_KEY` the stored Factus accounts cannot be read.

## Update

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

Database migrations run when the API starts. Take a backup first.

## Verify against a real database

On a machine with Docker and the .NET SDK, from `api/`:

```bash
docker run -d --name sportta-test -e POSTGRES_PASSWORD=test -p 55432:5432 postgres:17-alpine
SPORTTA_TEST_DB="Host=localhost;Port=55432;Database=sportta_test;Username=postgres;Password=test" dotnet test
docker rm -f sportta-test
```

## Before going live

- Run the database tests above.
- Test a payment in the Factus sandbox, then set `FACTUS_URL=https://pay-api.factus.com.co`.
- Update the n8n agent using `api/AGENT.md`.
- Replace any key that was committed in the old API settings.
