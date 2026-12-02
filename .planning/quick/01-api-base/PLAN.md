# Quick 01: API base

- Solution api/ with Sportta.Api and Sportta.Api.Tests
- Entities for the whole MVP, EF mappings, indexes, exclusion constraint, initial migration
- Tenant context, global filters, write guard
- Courts slice as the reference Controller -> Service -> Repository
- Idempotency filter, background job queue with retries, Mongo log pipeline with file fallback and redaction
- Dockerfile and docker-compose
- Done when: build and tests pass
