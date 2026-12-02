# Sports court booking SaaS (MVP)

- web/: Angular 22 view (copied from malla/malla). Rules in web/CLAUDE.md and web/SPEC.md.
- api/: new .NET 10 API, PostgreSQL, MongoDB for logs. Replaces sportta/ (kept as reference, ignored by git).

## Decisions
- Layered MVC in one project: Controllers -> Services -> Repositories -> Data. No MediatR, no generic repository.
- Multitenant: one database, business_id, EF global filters, composite foreign keys.
- Agent authenticates with a per-business token (hashed). Players are identified by phone inside a business.
- Bookings in 1-hour blocks; overlap prevented by a PostgreSQL exclusion constraint.
- Idempotency-Key header on creating endpoints.
- Background work in a PostgreSQL job table with retries.
- Logs go to MongoDB with retries; fallback to the logs/ folder. Only ids, never personal data or secrets.
- Payments: Factus Pay, one account per business. Roles: Admin, Receptionist.
- Availability and dynamic rates are global per business, as in the view.
- Scope: features visible in the view, agent endpoints, manual booking modal in the calendar.
- Code in English, UI in Spanish, no comments in code.
