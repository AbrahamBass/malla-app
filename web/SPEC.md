# SPEC — Sports Court Booking System

> Audience: developers and AI agents working on this repo.
> Status: **draft v0.1**. Sections marked `TBD` or listed in *Open questions* are not decided — do not invent answers, ask the owner.
> Project rules and conventions live in [CLAUDE.md](CLAUDE.md). This file defines **what** we build; CLAUDE.md defines **how**.

## 1. Purpose

A web system to **book sports courts** (e.g. football, padel, tennis, basketball). Customers find an available court, pick a time slot, and book it. Venue staff manage courts, schedules, prices and bookings.

This project is a **migration** of an existing booking system to a new stack. Goal: functional parity first, then improvements. The legacy system is the source of truth for business rules until this spec says otherwise.

## 2. Stack

| Concern | Choice |
| --- | --- |
| Framework | Angular 22 (standalone, zoneless, signals) |
| UI library | ng-zorro-antd 22 (Ant Design for Angular) |
| Styles | Less |
| Language | TypeScript (strict) |
| Unit / integration tests | Vitest (`ng test`) |
| E2E / performance tests | TBD — proposed: Playwright (E2E), Lighthouse CI + Vitest `bench` (performance) |
| Backend / API | TBD (see Open questions) |

## 3. Domain glossary

Use these exact English terms in code, files, routes and API fields. Do not introduce synonyms.

| Term | Meaning |
| --- | --- |
| `Venue` | A physical location (sports complex) that owns courts. |
| `Court` | A single bookable playing area inside a venue. |
| `Sport` | The sport a court is used for (football, padel, ...). |
| `Slot` | A bookable time window on a court (start + end). |
| `Booking` | A customer's reservation of one court for one slot. |
| `Customer` | Person who makes a booking. |
| `Staff` | Venue employee managing courts and bookings. |
| `Price` | Cost of a slot; may vary by court, time, day. |
| `Schedule` | Weekly opening hours of a venue or court. |
| `Block` | A period a court is unavailable (maintenance, event). |

Booking states (proposed, confirm against legacy): `pending` → `confirmed` → `completed`; `pending|confirmed` → `cancelled`; `confirmed` → `no_show`.

## 4. Actors and roles

- **Customer** — searches availability, books, views and cancels own bookings.
- **Staff** — manages bookings of their venue, blocks courts, handles walk-ins.
- **Admin** — manages venues, courts, sports, prices, schedules, users.

Permissions matrix: `TBD` (derive from legacy).

## 5. Functional scope

### 5.1 MVP (parity with legacy — priority order)

1. **Availability search** — filter by venue, sport, date, time range; list available slots per court.
2. **Create booking** — select court + slot, confirm; prevent double booking.
3. **My bookings** — list, view detail, cancel (subject to cancellation rules).
4. **Staff booking management** — calendar/grid view of courts × time, create/edit/cancel bookings, mark `no_show`/`completed`.
5. **Court & schedule management** — CRUD for venues, courts, sports, schedules, blocks.
6. **Pricing** — price per court/time rule; total shown before confirming.
7. **Auth** — login, role-based route access.

### 5.2 Later (not in MVP — TBD)

Payments, notifications (email/SMS/WhatsApp), recurring bookings, waiting list, reports, multi-venue chains, memberships.

Finance recommendations for after the first cash report (priority order):

1. **Cierre de caja:** shift with opening, cash count (arqueo) against the expected cash, and the difference.
2. **Reembolsos y devoluciones** when a booking is cancelled, linked to the original payment.
3. **Cuentas por cobrar:** bookings with a pending balance (advance paid, rest due) with reminders.
4. **Registrado por and audit trail** (who created or voided each movement, and when) once there is a login.
5. **Exportar a Excel/CSV** and a **receipt/voucher PDF** per payment.
6. **Gráfico ingresos vs egresos**, comparison with the previous period and top expense categories.
7. **Presupuesto por categoría** with alerts, and digital wallets (Nequi, Daviplata) as payment methods.

Authentication backlog (the login page is view only today): real sign-in behind a `core/` port with an adapter wired in `app.config.ts`, session persistence and sign-out, "remember me", route guards, lockout after failed attempts, password recovery, role-based access (Administrador / Recepcionista), a business code for multi-business SaaS, and "registrado por" in the cash report.

## 6. Core business rules

Rules marked ⚠ are **assumptions to be verified against the legacy system** before implementing.

- A court cannot have two active bookings that overlap in time. (Hard invariant, enforced server-side and checked client-side.)
- A booking cannot be created in the past.
- A booking must fit inside the court's schedule and must not overlap a `Block`.
- ⚠ Slot duration is fixed per court (e.g. 60 or 90 min).
- ⚠ Cancellation is allowed until N hours before start; N is configurable per venue.
- ⚠ Prices are stored as integer minor units (no floats).
- ⚠ All times stored in UTC; displayed in the venue's timezone.
- Cancelled and `no_show` bookings free the slot (⚠ `no_show` — confirm).
- Weekly availability is **global** (all courts): each weekday is active or inactive and, when active, has exactly one opening and one closing time; closing must be after opening.
- **Maximum days ahead** (integer 0–365): a booking can only be made for a date up to that many days after today.
- **Exceptions** override the weekly schedule for a specific date: either the whole day is blocked, or one or more time ranges are blocked. A date blocked all day cannot get extra ranges; blocking a date all day replaces its ranges; identical ranges are not duplicated.
- ⚠ Exceptions are not validated against the weekly hours (a block outside opening hours is allowed) — confirm.
- A **dynamic rate** is a fixed **price per hour** (positive whole number) that replaces the court's base price. It applies globally (all courts) either on a **weekday** (recurring every week) or on one **specific date**, and covers the **whole day** or a **time range** within it. Without a matching rate the court's base price applies.
- A specific-date rate has priority over weekday rates (resolution is applied when pricing is implemented).
- Two rates on the same weekday, or on the same date, cannot overlap in time (ranges that only touch, like 18–20 and 20–22, are allowed). A full-day rate overlaps every range of that day. A rate created for several weekdays is stored as one rate per weekday and fails as a whole if any weekday conflicts.
- Time ranges end at most at 23:45 (time-picker limit); use "whole day" to cover until midnight.
- A **cash movement** has a date, concept (1–80 characters), type (`income` | `expense`), category, payment method (`cash`, `card_terminal`, `transfer`, `other`), amount (positive whole number) and source (`manual` | `booking`).
- A manual movement's category must belong to its type (income: `sales`, `other_income`; expense: `payroll`, `supplies`, `utilities`, `rent`, `maintenance`, `other_expense`); the `booking` category is reserved to automatic movements. Manual movements cannot be dated in the future.
- Booking payments (advance or full payment) appear in the cash report as automatic incomes (source `booking`) that cannot be edited or voided from the cash report.
- A wrong manual movement is **voided with a mandatory reason**, never deleted: it stays visible (struck through, with the reason) and is excluded from every total. The balance is incomes minus expenses of the active movements in the filtered period; each payment method shows its net amount.
- A booking belongs to one court, one date and one time range and has a status: `pending`, `confirmed`, `completed`, `cancelled` or `no_show`. Cancelled and no-show bookings stay visible (faded) in the calendar.
- The calendar week runs Monday → Sunday. In week mode, selecting any day selects its whole week; in day mode it selects that single day.
- The calendar's visible hours span the earliest opening to the latest closing of the active days in the Availability schedule (default 08:00–22:00 when no day is open); each day's closed hours are shaded.
- The court filter controls which courts' bookings are shown; it never changes the data.

## 7. Architecture

**Clean Architecture**, organized by feature. Each feature is a vertical slice with four layers under `src/app/`:

```
core/                 app-wide wiring: config, interceptors, guards, error handling
shared/               reusable dumb UI (components, pipes, directives) and framework-free utils
layout/               shell, header, sider
features/<feature>/
  domain/             entities, value objects, domain rules, domain errors, repository ports
  application/        use cases, feature state (signals)
  infrastructure/     repository implementations (HTTP), DTOs, mappers
  presentation/       routes, pages, components, templates, styles
```

Features: `availability`, `booking`, `court`, `venue`, `pricing`, `auth`.

**Dependency rule** — dependencies point inward only:

```
presentation → application → domain ← infrastructure
```

| Layer | May depend on | Must not depend on |
| --- | --- | --- |
| `domain` | nothing (plain TypeScript) | Angular, RxJS, ng-zorro, HTTP, browser APIs |
| `application` | `domain`, Angular DI/signals | `infrastructure`, `presentation`, ng-zorro |
| `infrastructure` | `domain`, `HttpClient` | `application`, `presentation` |
| `presentation` | `application`, `domain` types, `shared`, ng-zorro | `infrastructure` |

- **Ports and adapters:** the domain declares repository ports (abstract classes, e.g. `BookingRepository`). `infrastructure` implements them (e.g. `BookingHttpRepository`). The binding is done in the feature's route `providers`, so tests can swap in fakes.
- **Use cases:** one class per use case (`CreateBooking`, `CancelBooking`, `FindAvailableSlots`), single public `execute` method, orchestrates domain rules and repositories.
- **Domain rules** (overlap, availability, pricing, cancellation) are pure functions or small classes with no I/O.
- **Mapping:** API DTOs are converted to domain entities in `infrastructure` mappers; DTOs never leak past that layer.
- **Errors:** domain failures are typed domain errors (e.g. `SlotTakenError`), translated to UI messages in `presentation`.
- Features are **lazy loaded** and must **not** import from other features. Shared concepts go in `core` or `shared`.
- **Cross-feature data goes through a port in `core/`.** Example: `core/OpeningHours` (the weekly schedule) is implemented by availability's `WeeklyScheduleState` and wired in `app.config.ts`; the bookings feature only knows the port.
- `shared/domain` holds the framework-free primitives used by several features (`Weekday`, `TimeOfDay`, `IsoDate` and their helpers); `shared/ui` holds reusable presentation pieces (`TimeField`, weekday labels, time-picker helpers); `shared/testing` holds test providers. Check there before copying code between features.
- State uses Angular **signals**; no external state library unless justified in this file.
- UI uses ng-zorro-antd; do not add another UI library.

### 7.1 App shell and UI design tokens

SaaS app: every page lives inside the shell (`layout/shell`): brand header on top, white sidebar on the left, page content on the right. The login page (`/login`) lives outside the shell; the header shows the signed in employee and its logout icon ends the session and opens `/login`.

**Sidebar** (`layout/sidebar`): white, 240 px, flat list of links (Disponibilidad, Configuración). The active link has a light brand-tint background, a 3 px brand bar on the left and bold text. The header menu button opens and closes it with a slide animation.

| Viewport | Behavior |
| --- | --- |
| Desktop (≥ 992 px) | Open on load, **part of the layout**: closing it slides it out to the left and the page content expands to fill the space. Never overlaps content. |
| Tablet and phone (< 992 px) | Closed on load, **overlays** the content with a dark backdrop; closes on backdrop click or after navigating. |

**Navigation icons:** every link has its own custom two-tone SVG icon drawn for this project (solid brand color + a lighter tint via `fill-opacity`, all painted with `currentColor`), defined in `layout/sidebar/nav-icons.ts` and registered through `provideNzIcons`. Stock Ant icons are not used for navigation. A new link requires drawing its icon.

| Token | Value |
| --- | --- |
| Primary / brand color | `#001f61` (header, card headers, primary buttons) |
| Page background | `#e4e8f2` |
| Font | Noto Sans 400 / 700 (`src/assets/fonts`) |
| Header | 48 px; left: menu toggle + cloud icon + "Cloud"; right: `Full Name @username` + logout icon, white |
| Cards | `nz-card`, 8 px radius, slim 40 px header in brand color with white title |

Theming rule: all tokens live as Less variables in `src/styles.less`, and are also exposed as CSS variables (`--brand-color`, `--brand-tint`, `--page-background`) for component styles. ng-zorro style entries are imported per component there; when a page uses a new ng-zorro component, add its `style/entry.less` import.

### 7.2 Settings page (view only for now)

Route `/settings`, four cards, each with a form and a table of existing records: **Perfil** (full name, role name, username), **Políticas de pago** (policy name, payment percentage), **Canchas** (court name, price per hour, category, optional payment policy), **Empleados** (full name, username, role). Data is static placeholder content in `features/settings/presentation/settings-preview.ts`; the domain, use cases and repositories come in the logic phase.

### 7.3 Availability page (local interactions, no persistence yet)

Route `/availability` (no sidebar link yet). Two cards:

- **Disponibilidad semanal:** maximum days ahead input; Monday→Sunday rows with an activate switch, opening and closing time (15-minute step) and a **Replicar** button that copies that day's state and hours to all the others; invalid range shows an error and disables saving.
- **Excepciones horarias:** mini calendar with multi-day selection (past days disabled, days with exceptions marked), a **Bloquear todo el día** checkbox or a from/to range, **Agregar excepción**, and a table of exceptions with delete.

State lives in component signals and is lost on reload. Rules are pure functions in `features/availability/domain` (replicate day, add/remove exceptions, validations). Use cases, repositories and persistence come later.

### 7.4 Dynamic rates page (local interactions, no persistence yet)

Route `/dynamic-rates`, sidebar link **Tarifas dinámicas**. One shared state (`DynamicRatesState`, provided by the route) feeds every card:

- **Nueva tarifa:** choose weekdays (several at once) or, with **Aplicar solo a una fecha específica**, one calendar date; price per hour; **Todo el día** or a from/to range. The form shows the overlapping rates and blocks adding while there is a conflict or an invalid range.
- **One card per weekday (Lunes → Domingo):** the rates configured for that day (whole day or range, price, delete) and a decorative 24-hour bar showing the covered hours; empty state explains that the court's base price applies.
- **Fechas específicas:** table of rates tied to a concrete date, sorted by date, with delete.

Rules live as pure functions in `features/dynamic-rates/domain` (overlap, conflicts, add/remove, ordering); use cases and persistence come later.

### 7.5 Calendar page

Route `/calendar` (home), sidebar link **Calendario**. One shared state (`BookingCalendarState`, provided by the route) feeds every card:

- **Calendario (mini month calendar):** month-by-month navigation with arrows; highlights the selected week (week mode) or day (day mode), today, and dots on days with bookings; clicking a day selects its week or that day.
- **Canchas (filter):** a checkbox per court (with its color), "Todas las canchas", and **Solo** to see one court only.
- **Estados (legend):** the marker of each status (pending dashed, confirmed solid, completed with a check, cancelled struck through and faded, no-show hatched).
- **Reservas (big calendar):** toolbar with ‹ Hoy › and the range title, plus a **Semana | Día** switch. Week mode = 7 day columns with simultaneous bookings side by side; day mode = one column per visible court. Bookings are colored by court; hours and shaded closed time follow Availability. Clicking a booking opens a detail dialog (customer, court, date, hours, total, status).

Tapping a free hour opens **Nueva reserva** (court, duration in whole hours, customer name and phone, payment pending, cash, card terminal or transfer); a paid amount appears in the cash report as an automatic income. The detail dialog confirms or cancels a pending booking; a confirmed booking that already started can be finished (the customer attended) or marked as no show, and can be cancelled at any time. Editing a booking is out of scope. On phones the big calendar is shown first and scrolls horizontally inside its card.

### 7.6 Cash report page

Route `/cash-report`, sidebar link **Reporte de caja**. One shared state (`CashReportState`, provided by the route) feeds every card:

- **Resumen del periodo:** total ingresos, egresos and balance of the filtered rows plus the net per payment method.
- **Registrar movimiento:** fecha (default today, not in the future), tipo (Ingreso | Egreso, default Egreso), concepto, categoría (limited to the type), forma de pago (Efectivo default) and monto; the button stays disabled until everything is valid.
- **Movimientos:** filters (date range with presets Hoy / Últimos 7 días / Este mes, tipo, forma de pago, categoría, search by concept, **Limpiar filtros**; default period = last 30 days) and a paginated table (date, concept, category, payment method, signed amount, origin tag, **Anular** / **Anulado**). Voiding opens a dialog that requires a reason.

Rules are pure functions in `features/cash-report/domain`; persistence, booking integration and "registrado por" come later.

### 7.7 Login page (view only)

Route `/login`, outside the shell (no header or sidebar). A deliberately simple, **all-white page without a card or side panels**, one centered column (max 280 px) at the same position on every screen size:

- Cloud logo with the "CLOUD" wordmark in brand blue.
- **Usuario** and **Contraseña** fields (placeholders only; real labels and the "Iniciar sesión" heading are visually hidden for assistive technology; `autocomplete` values set; show/hide eye on the password) and a full width **Ingresar** button. Empty fields show "Ingresa tu usuario" / "Ingresa tu contraseña" after the field is touched or the form is submitted.
- Footer line "funciona en **Software de reserva Malla**" under a thin divider.

Submitting signs in against `POST /api/auth/login` and opens the calendar; failures show a message under the fields. The session lives in `sessionStorage` for the browser tab and lasts 8 hours (`core/session`). Every page inside the shell requires a session; Disponibilidad, Tarifas dinámicas and Configuración require the administrator role. Credentials are username + password.

### 7.8 Agent token

Each business gets a token for its agent when it signs up. Configuración has a **Token del agente** card: it shows only the start of the current token and can generate a new one, shown once, which revokes the previous one.

### 7.9 Persistence

Configuración, Disponibilidad and Tarifas dinámicas read and write through the API. Pages start empty and load on open. Availability exceptions and dynamic rates update on screen at once and reload from the API if it rejects the change. Creating an employee requires a password of at least 8 characters. A payment policy used by an active court cannot be deleted, and nobody can delete their own user.

### 7.10 Booking rules enforced by the API

Bookings are whole hours inside the weekly schedule, outside blocked ranges, from the current hour up to the maximum days ahead. The database rejects overlapping bookings on a court. A pending booking whose hold expired frees its hours. Each hour is priced with the date rate, otherwise the weekday rate, otherwise the court price; a rate applies to an hour when it covers the start of that hour.

### 7.11 Cash report persistence

The API filters and pages the movements (8 per page) and totals every match. Manual booking payments arrive as automatic incomes. Voiding keeps the movement with its reason and booking incomes cannot be voided.

### 7.12 Factus Pay

Configuración has a **Factus Pay** card with the account email and password. Saving shows the webhook URL and key once. Payments requested by the agent are described in `api/AGENT.md`; the manual booking dialog does not generate QR codes.

### 7.13 Delivery

The shell is loaded on demand; the initial bundle is about 825 kB. The API logs database commands slower than 300 ms and its tests require the main reads to answer within 500 ms. Deployment is described in `DEPLOY.md`.

### 7.14 Subscription and platform area

Each business has a 15 day trial, then 5 days of grace, then it is blocked until it pays COP 129.900 per month with a Factus Pay QR (each paid month also has 5 days of grace). The API answers 402 `SUBSCRIPTION_BLOCKED` to every business endpoint except sign in, profile and `/api/subscription/*`; the web sends the user to `/subscription`, which shows the status, the QR (administrators only), an "Ya pagué" button, automatic polling and the payment history. A banner above the content warns during the last 5 days of a trial or paid month and during the grace. A new business starts with a temporary password: `/change-password` is mandatory before anything else.

There is no public signup. The platform owner signs in with the same login form, lands on `/platform` (list of businesses with access state, create business, detail with invoices and history, extend trial, register manual payment, suspend and reactivate) and cannot open business routes. Rules and API contract: `.planning/quick/27-subscriptions.md`.

### 7.15 Classes

Padel classes: the Clases section lists the week's sessions (individual or group, seats, payments) and lets staff add or cancel students and classes; admins manage instructors (mandatory photo, weekly windows, days off, offers with price and capacity) in the Profes tab. A class takes one hour of a court of the instructor's sport through a `confirmed` booking marked `isClass` (it shows as "Clase" in the calendar and cannot be changed from there) and its payments appear in the cash report as the category "Clases". Contract and rules: `.planning/quick/29-classes.md` and `29-contract.md`.

## 8. Quality requirements

### 8.1 Testing (mandatory)

Every change ships with tests. See CLAUDE.md for conventions.

| Level | Scope | Tooling | Target |
| --- | --- | --- | --- |
| **Unit** | `domain` rules, use cases (with in-memory fakes), mappers, pipes, component logic | Vitest | `domain` + `application` ≥ 90% coverage, overall ≥ 80% |
| **Integration** | repositories against mocked HTTP; pages with template, router and fake repositories | Vitest + Angular `TestBed` | every feature has a happy-path and error-path flow |
| **E2E** | critical journeys: search → book → cancel; staff manages a booking | Playwright (TBD) | MVP journeys 1–4 |
| **Performance** | bundle size, runtime hot paths, page load | angular.json budgets, Vitest `bench`, Lighthouse CI | see 8.2 |

### 8.2 Performance (initial targets — adjust with data)

- Initial bundle: warn 500 kB, error 1 MB (current budget; ng-zorro CSS is the main cost — evaluate switching to on-demand Less/theme imports).
- Lighthouse (mobile): Performance ≥ 90, LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.
- Availability grid (courts × slots) must render and update without jank: use `OnPush`/signals, virtual scroll for large lists, `track` in every `@for`.
- Availability computation over a full day for 50 courts: benchmarked, target ≤ 50 ms (TBD baseline).

### 8.3 Other

- **Accessibility:** WCAG 2.1 AA; keyboard navigable; rely on ng-zorro a11y, do not break it.
- **i18n:** code is English; UI strings TBD (see Open questions) — never hardcode user-visible text in logic, keep it in templates / a translation layer.
- **Security:** validate all input; no secrets in repo; follow OWASP basics; auth tokens never in `localStorage` if avoidable (TBD with backend).
- **Browser support:** latest evergreen (Chrome, Edge, Firefox, Safari).
- **Clean code:** SOLID, small functions, intention-revealing names, no duplication. Rules in CLAUDE.md are binding.
- **No comments:** code is self-explanatory through names and structure. Nothing the agent writes contains comments (see CLAUDE.md).

## 9. Migration plan

1. Inventory the legacy system: screens, endpoints, DB schema, business rules, users/roles. → fill the gaps in this spec.
2. Port domain rules first as pure, tested functions (overlap detection, availability, pricing, cancellation).
3. Migrate feature by feature in MVP order (5.1), each with parity tests derived from legacy behavior.
4. Data migration strategy for existing bookings/customers: TBD.
5. Cut-over plan: TBD.

Legacy behavior that differs from this spec must be recorded here (section 10) with the reason.

## 10. Decisions log

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-10-08 | Angular 22.2 + ng-zorro-antd 22.1, zoneless, Less, no SSR | Latest stable, compatible pair |
| 2026-10-08 | Clean Architecture per feature (domain / application / infrastructure / presentation) | Testable business rules, backend-agnostic domain, easier migration from legacy |
| 2026-10-08 | Clean code rules; no comments in code | Readability through naming and structure |
| 2026-10-08 | First delivery is view only: app shell (header) + Settings page with static data | Validate look and structure before implementing logic |
| 2026-10-08 | UI text in Spanish (`es_ES`); code in English | Target users are Spanish speaking |
| 2026-10-08 | Sidebar pushes content on desktop (open by default, slides out) and overlays on tablet/phone (< 992 px); no icon rail | Requested behavior; keeps content usable on small screens |
| 2026-10-08 | Navigation icons are custom two-tone SVGs in the brand blue, one per link | Consistent identity; stock Ant icons rejected |
| 2026-10-08 | Dynamic rates: fixed price per hour, global, several weekdays at once, optional single specific date, overlaps blocked | Requested behavior; simplest model that stays unambiguous |
| 2026-10-08 | Weekday/time/date primitives, `TimeField` and UI testing providers moved to `shared/` | Features must not import each other; two features now need them |
| 2026-10-08 | Calendar: view only with a detail dialog; color per court, status by marker; day view = column per court; hours follow Availability | Requested behavior |
| 2026-10-08 | `OpeningHours` port in `core/`, implemented by availability and wired in `app.config.ts` | Bookings needs the schedule without importing the availability feature |
| 2026-10-08 | Home (`/`) redirects to the calendar | The calendar is the main page |
| 2026-10-08 | Cash report: summary + filters + categories; booking payments as automatic incomes; wrong manual movements are voided with a reason; methods cash/card terminal/transfer/other | Requested scope; traceability over deletion |
| 2026-10-08 | Cash report starts with local state and sample data; CSV export and digital wallets postponed | Validate the flow before persistence and integrations |
| 2026-10-08 | Login is view only (username + password): no authentication, simulated users, session, guards, remember-me, lockout or password recovery yet | Requested scope; authentication waits for the backend |
| 2026-10-08 | Availability: global scope, one time range per day, exceptions as full-day or time-range blocks | Simplest model matching the first requirements; breaks handled as exceptions |
| 2026-10-08 | Availability page works with local state first (no persistence); sidebar still pending | Validate the interactions before wiring use cases and API |
| 2026-10-08 | Dates use ng-zorro's native adapter (`provideNzNativeDateAdapter`, locale `es`, Monday first) instead of date-fns | No extra dependency; Spanish weekday names |
| 2026-10-08 | ng-zorro themed through Less variables with per-component style imports (no prebuilt CSS) | Brand colors need Less variables; full CSS was 557 kB, per-component is 299 kB |
| 2026-12-02 | Backend is the new API in `api/`; username + password sign in, roles Administrator and Receptionist, session in `sessionStorage` | MVP authentication |
| 2026-12-12 | Subscriptions: one plan at COP 129.900, 15 day trial, 5 day grace, monthly QR payment, manual payment as backup, platform owner creates every business | Cash flow and a single clear offer; the WhatsApp agent is the differentiator, so no plan without it |

## 11. Open questions (owner to answer)

1. **Backend:** what does the new frontend talk to? Reuse the legacy API, or a new one? Stack, auth mechanism, base URL, OpenAPI spec available?
2. **Legacy system:** what stack, and can an agent read its code/DB schema? Where is it?
3. ~~UI language~~ Resolved: Spanish (`es_ES`). Multi-language support is not planned yet.
4. **Timezone/currency:** single venue timezone and currency, or multiple?
5. **Roles:** exact roles and permission matrix.
6. **Payments:** online payment in MVP, or pay at venue?
7. **Cancellation / no-show rules:** exact policy and penalties.
8. **Slot model:** fixed duration per court, or customer picks any duration?
9. **Scale:** expected venues, courts, bookings/day, concurrent users (drives performance targets).
10. **E2E/perf tooling:** confirm Playwright + Lighthouse CI.
