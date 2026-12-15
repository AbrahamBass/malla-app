# Quick 29: padel classes (instructors) in the web app and WhatsApp

Status: done 2026-12-14. API 389 tests passing, web 1962 tests and build green, n8n flow 199 scripted checks, checked in the browser against the demo API. Contract: `29-contract.md`. Depends on quick 28 task 1 (image store).

## Decisions (user, 2026-12-14)
- Classes work like court bookings: the player books in WhatsApp, sees the instructors with their photo and picks a time.
- Instructor photo is mandatory (trust); the admin uploads it in the web app.
- Individual and group classes (with a student limit), on the instructor's own availability. A class uses one court for the hour.
- One price per class that already includes the court. Same advance-by-QR policy as courts.
- Group classes have no minimum of students.
- WhatsApp: interactive messages with photo inside the 24 hour window (the player always writes first, so no template is needed there); approved templates only for messages sent without an open conversation. No media carousel (Meta bills it as marketing).

## Model
- `instructors`: name, short bio (max 240), sport category (matches `Court.Category`, e.g. Pádel), photo (required), is_active.
- `instructor_availability`: weekday, from hour, to hour (whole hours), plus date exceptions (vacation, day off), same pattern as court availability.
- `class_offers` per instructor: kind `Individual` or `Group`, price (individual: per class; group: per student), capacity (group, 2 to 12), active.
- `class_sessions`: instructor, offer, court, date, start hour (always 1 hour), status, capacity. An individual class has one session per booking. A group session is created by the first student and stays open until full.
- `class_enrollments`: session, customer, booking payment (reuses `BookingPayment` and cash movements), status. Each student pays their own seat.
- A session occupies its court like a booking, so the existing overlap guard (exclusion constraint) keeps working: bookings and class sessions share the court-hour lock. The instructor cannot be in two sessions at the same hour (same kind of constraint on instructor and hour).
- Court choice is automatic: the first free active court whose category matches the instructor's sport. Not visible to the player.
- Cancellation uses the business notice hours already configured. A paid advance is not refunded by the system (Factus Pay offers no refunds), same as bookings.

## WhatsApp flow (inside the 24 h window)
1. Menu gets "Clases" (the welcome template changes to 4 buttons, needs new Meta approval).
2. One interactive message per instructor (maximum 5 per screen, "Ver más" for the rest): photo header, name, bio, price, button "Ver horarios".
3. List with the next free hours of that instructor (maximum 10 rows, day and hour).
4. If the instructor has individual and group offers, two reply buttons ask which one.
5. Booking created, QR sent when an advance is due, confirmation buttons as for courts. Group: shows the seats left.
Photos are sent by public image URL (the image service URL), never uploaded to Meta each time.

## Notifications outside the window (new templates to approve)
`clase_confirmada`, `recordatorio_clase`, `clase_cancelada` (utility). Instructors are not notified in version 1: the club sees every class in the calendar.

## Web app
- Navigation "Clases": instructors (card with required photo upload, bio, sport, availability, offers), class list of the week.
- The booking calendar shows class sessions in their own color on the court they use and lets staff add or cancel a class by hand.
- Cash report records class payments with a category "Clases".
- Settings of the center shows an "Clases" switch (off by default) so centers without classes see nothing new.

## Limits (not in this version)
Packs or monthly passes, waiting lists, instructor login or app, instructor payroll or commissions, recurring weekly classes, minimum students, levels or ages, refunds, notifications to instructors, reviews.

## Tasks
1. API model, migrations, rules (availability, capacity, double booking) with exhaustive tests.
2. Instructor and offer endpoints, photo upload through the image store (mandatory), tests.
3. Agent endpoints (`/api/agent/instructors`, `/api/agent/classes/availability`, `/api/agent/classes/bookings`) and AGENT.md.
4. n8n flow: menu option, photo messages, hour list, offer buttons, booking; templates doc update and tests with the template checker.
5. Web: Clases section, calendar integration, cash category, tests and browser check.
6. Docs and state.

## Open points
- Image service account from quick 28.
- Meta approval for the 4-button menu and 3 new templates.
- Price rounding and the minimum Factus charge (10.000 COP) for cheap classes: below it the class is booked without advance.

## Result and notes
- Built: instructors with required photo (one photo, uploading replaces it), weekly windows and days off, offers (individual or group 2 to 12 seats), availability by instructor and court, enrollment by agent (QR advance held 20 minutes, released by a job or lazily) and by staff (no advance), cancellation with the business notice for the agent, payments on the class hold booking attributed to the paying student (notification carries the student's name and phone), payments that arrive after cancellation go to `needsReview`, web section and calendar/cash integration, WhatsApp flow (cards with photo, day list, hour list, offer buttons, QR, my bookings and cancel with classes).
- Changes from the plan: no class reminder template (out of scope); templates to approve in Meta: `clase_confirmada`, `clase_cancelada`, `clase_no_disponible`, `clase_ya_inscrito`, `sin_clases`, `sin_horarios_clase`, and the 4-button `menu_bienvenida` and `no_entendido`.
- Known limits: more than 10 hour slots show only the first 10 in WhatsApp; the web enrollment retry after a network failure gets a new idempotency key (protected by `ALREADY_ENROLLED`); the flow was checked with scripts, not in a live n8n or with Meta.
