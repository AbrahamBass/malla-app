# Quick 19: working logs, audit trail and traceability

- Logs: Development writes readable daily JSONL files (no Mongo unless configured); startup logs where logs go; entries carry correlation id, business id and user id.
- Console: no SQL/query logs (EF commands and slow-query text removed from console), HttpClient noise hidden.
- Audit: `audit_events` table (business, employee id, action, entity type, entity id, short detail without personal data, correlation id, time) written in the same save as the change; admin endpoint `GET /api/audit` paged with an AuditQuery entity filter.
- Audited actions: bookings (create, status), payments, cash movements (create, void), courts, employees, payment policies, rates, availability, gateway, agent token, sign in / sign up.

Status: done. Logs: daily JSONL in api/src/Sportta.Api/logs (content root), 30 days retention, Mongo only when Logs:MongoConnectionString is set (no longer in Development); console hides SQL, HttpClient and slow-query lines. Audit: audit_events written by an EF SaveChanges interceptor (whitelisted fields only, no personal data); GET /api/audit (admin) with AuditQuery paging and filters. No web screen for the audit trail yet.
