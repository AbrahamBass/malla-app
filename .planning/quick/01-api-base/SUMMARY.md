# Quick 01: API base (done 2026-12-02)

Done inline, without GSD subagents, to save tokens.

Verified: build; 17 tests pass; running API writes request logs to local MongoDB and falls back to logs/pending when Mongo is unreachable.

Not verified (no PostgreSQL or Docker on the machine): migrations, booking exclusion constraint (test written, skipped), job claiming SQL, cleanup worker, Docker images.
