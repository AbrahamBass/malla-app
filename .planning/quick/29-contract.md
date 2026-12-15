# Quick 29 API contract (padel classes)

JSON camelCase, enums as camelCase strings (`individual`, `group`, `held`, `confirmed`, `cancelled`, `open`). Errors are ProblemDetails `{status, title, code, correlationId}`; `INSTRUCTOR_INCOMPLETE` also carries `missing: string[]`. Creating endpoints require the `Idempotency-Key` header.

## Staff endpoints (JWT; Admin changes data, Receptionist can read and handle enrollments)
- `GET /api/instructors` -> `Instructor[]`; `GET /api/instructors/{id}` -> `Instructor`.
  `Instructor = { id, name, bio, category, isActive, photo: Image|null, windows: [{weekday:'monday'..'sunday', startHour, endHour}], daysOff: 'yyyy-MM-dd'[], offers: [{id, kind:'individual'|'group', price, capacity, isActive}], missing: string[] }`. `Image = { id, position, url400, url800, url1600 }`. `missing` lists what blocks activation (photo, offers, schedule, courts of the same category), in Spanish.
- `POST /api/instructors` (Admin) body `{name, bio, category, isActive}` -> 201 `Instructor`. Always created inactive.
- `PUT /api/instructors/{id}` (Admin) same body -> `Instructor`. `isActive: true` answers 409 `INSTRUCTOR_INCOMPLETE` (with `missing`) when something is missing.
- `PUT /api/instructors/{id}/schedule` (Admin) body `{windows:[{weekday,startHour 0-23,endHour 1-24}], daysOff:['yyyy-MM-dd']}` replaces everything. 400 `OVERLAPPING_WINDOWS` / `INVALID_RANGE`. An active instructor cannot be left with no windows (409 `INSTRUCTOR_INCOMPLETE`).
- `PUT /api/instructors/{id}/offers` (Admin) body `{offers:[{id|null, kind, price 1-100000000, capacity, isActive}]}`; ids update in place, new ones are created, offers left out are deactivated. `individual` needs capacity 1, `group` 2 to 12 (400 `INVALID_CAPACITY`). An active instructor needs at least one active offer.
- `DELETE /api/instructors/{id}` (Admin) -> 204, deactivates (never deletes).
- Photo: `POST /api/images` multipart with `ownerType=instructor`, `ownerId=<instructor id>`, `file`. Exactly one photo: uploading again REPLACES it. `DELETE /api/images/{id}` answers 409 `PHOTO_REQUIRED` while the instructor is active.
- `GET /api/classes?from=yyyy-MM-dd&to=yyyy-MM-dd` (max 31 days) -> `[{id, instructorId, instructorName, courtId, courtName, bookingId, date, startHour, endHour, kind, capacity, status:'open'|'cancelled', seats:[{id, customerName, customerPhone, status:'held'|'confirmed'|'cancelled', seatPrice, paid}]}]`. `bookingId` is the court hold (a booking with `isClass: true`).
- `GET /api/classes/availability?instructorId=&date=` -> `{instructorId, date, slots:[{hour, offers:[{offerId, kind, price, seatsLeft}]}]}`.
- `POST /api/classes/enrollments` (Idempotent) body `{instructorId, offerId, date, startHour, customerPhone, customerName?}` -> 201 `{id, sessionId, instructorId, instructorName, courtId, courtName, date, startHour, endHour, kind, capacity, seatsLeft, seatPrice, status, payment:null}`. No advance is charged on staff enrollments (status `confirmed`). Errors: 404 `INSTRUCTOR_NOT_FOUND`, `OFFER_NOT_FOUND`, `CUSTOMER_NOT_FOUND` (new phone without name); 409 `TIME_CONFLICT`, `CLASS_FULL`, `ALREADY_ENROLLED`, `CLASS_OFFER_MISMATCH`.
- `DELETE /api/classes/enrollments/{id}` -> 204 (no notice rule for staff). `POST /api/classes/sessions/{id}/cancel` -> 204 (cancels every seat and frees the court).
- `GET /api/bookings?from&to` items now carry `isClass: boolean`. A class hold is a `confirmed` booking; `POST /api/bookings/{id}/status` on it answers 409 `CLASS_BOOKING` (manage it from Clases).
- Cash movements gain the category `class` (concept "Pago QR de clase").

## Agent endpoints (`X-Agent-Token`)
- `GET /api/agent/classes/instructors` -> `[{id, name, bio, category, photoUrl, offers:[{id, kind, price, capacity}]}]` (only ready instructors).
- `GET /api/agent/classes/availability?instructorId=&date=` -> same shape as the staff availability; today's first slot starts one hour later.
- `POST /api/agent/classes/bookings` (Idempotent) body `{instructorId, offerId, date, startHour, customerPhone, customerName?}` -> 201 `{id, instructorName, courtName, date, startHour, endHour, kind, seatPrice, seatsLeft, status:'held'|'confirmed', payment: {amount, status, qr (data URI), brebKey, expiresAt}|null}`. `held` means an advance QR must be paid within 20 minutes; the payment webhook (`payment.settled`) then arrives with the paying student's name and phone.
- `POST /api/agent/classes/bookings/lookup` body `{phone}` -> `[{id, instructorName, courtName, date, startHour, endHour, kind, seatPrice, seatsLeft, status, payment:null}]` (upcoming, not cancelled).
- `POST /api/agent/classes/bookings/{id}/cancel` body `{phone}` -> 204. 404 when the phone does not own it, 409 `CANCELLATION_TOO_LATE` inside the business notice hours (default 2 h). The advance is never refunded.
- Class holds never appear in `/api/agent/bookings/*`.
