# CLAUDE.md

Sports court booking system — Angular 22 + ng-zorro-antd, migrated from a legacy app.
**Read [SPEC.md](SPEC.md) first** for scope, domain glossary and business rules. If SPEC.md marks something `TBD`/⚠, ask the user instead of guessing.

## Stack

Angular 22 (standalone, zoneless, signals) · ng-zorro-antd 22 · Less · TypeScript strict · Vitest · npm.

## Commands

```bash
npm start            # dev server (ng serve)
npm run build        # production build
npm test             # unit + integration tests (Vitest)
npx ng test --coverage
npx prettier --write .
```

Before saying a task is done: `npm run build` and `npm test` must pass.

## Language rules

- **All code is English**: identifiers, file names, folders, routes, commit messages, test names, API field names.
- Documentation (SPEC.md, CLAUDE.md, README) in English.
- User-visible UI text is not code: keep it in templates or a translation layer, never inside business logic. UI language is TBD in SPEC.md.
- Use the domain glossary in SPEC.md §3 (`Venue`, `Court`, `Slot`, `Booking`, ...). No synonyms (not `Field`, `Reservation`, `Pitch`, `Client`).

## Naming conventions

Names must be **short, clear and specific**. Say what it is, not how it works; no filler words.

| Thing | Style | Example |
| --- | --- | --- |
| Files / folders | `kebab-case` | `booking-list.ts`, `court-form/` |
| Classes, types, interfaces, enums | `PascalCase` | `Booking`, `SlotRange` |
| Variables, functions, methods, signals | `camelCase` | `availableSlots`, `cancelBooking()` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_SLOT_MINUTES` |
| Enum / union members | `PascalCase` / `snake_case` string literals matching the API | `'no_show'` |
| Booleans | `is` / `has` / `can` prefix | `isAvailable`, `canCancel` |
| Component selectors | prefix `app-`, kebab-case | `app-slot-grid` |
| Observables | no `$` suffix required; signals preferred | `bookings = signal<Booking[]>([])` |

Angular file/class naming follows the current CLI generators (no `.component` / `.service` suffix):

| Kind | File | Class / symbol |
| --- | --- | --- |
| Component | `booking-list.ts` | `BookingList` |
| Service | `booking-api.ts` | `BookingApi` |
| Guard (functional) | `auth-guard.ts` | `authGuard` |
| Pipe | `duration-pipe.ts` | `DurationPipe` |
| Directive | `focus-trap-directive.ts` | `FocusTrapDirective` |
| Interceptor (functional) | `auth-interceptor.ts` | `authInterceptor` |
| Entity / value object | `booking.ts`, `slot-range.ts` | `Booking`, `SlotRange` |
| Domain rule | `is-overlapping.ts` | `isOverlapping` |
| Domain error | `slot-taken-error.ts` | `SlotTakenError` |
| Repository port | `booking-repository.ts` | `BookingRepository` (abstract class) |
| Repository implementation | `booking-http-repository.ts` | `BookingHttpRepository` |
| Use case | `create-booking.ts` | `CreateBooking` (method `execute`) |
| DTO | `booking-dto.ts` | `BookingDto` |
| Mapper | `booking-mapper.ts` | `toBooking`, `toBookingDto` |
| Test | next to source, `*.spec.ts` | — |

Naming do / don't:

- Do: `slots`, `court`, `cancelBooking`, `isOverlapping`, `BookingApi`.
- Don't: `data`, `info`, `temp`, `item`, `handleStuff`, `bookingManagerHelperService`, abbreviations like `bkg`, `ctx` (except universally known ones: `id`, `url`, `dto`).
- A function name starts with a verb (`getSlots`, `createBooking`); a pure predicate starts with `is`/`has`/`can`.
- Generate files with the CLI (`npx ng g c features/booking/booking-list`) so names stay consistent.

## Architecture rules

This project uses **Clean Architecture per feature**. Full description in SPEC.md §7.

```
features/<feature>/
  domain/           entities, value objects, rules, errors, repository ports
  application/      use cases, feature state
  infrastructure/   HTTP repositories, DTOs, mappers
  presentation/     routes, pages, components
```

- **Dependency rule:** `presentation → application → domain ← infrastructure`. Never the other way.
- `domain` is plain TypeScript: no Angular, RxJS, ng-zorro, `HttpClient` or browser APIs. Business rules live here as pure functions/classes.
- `application` holds one use case per class with a single public `execute` method. It depends on repository **ports**, never on implementations.
- `infrastructure` implements the ports and maps DTOs ↔ domain entities. DTOs never leave this layer.
- `presentation` talks only to `application` (use cases / state). Components never use `HttpClient` or repositories directly, and never contain business rules.
- Bind ports to implementations in the feature's route `providers`.
- Domain failures are typed errors (`SlotTakenError`), not strings or generic `Error`. Presentation maps them to UI messages.
- Features are **lazy loaded** and **must not import other features**. Share through `core` or `shared`.
- `shared/` has no business rules of any feature. It holds only generic primitives: `shared/domain` (`Weekday`, `TimeOfDay`, `IsoDate` and helpers), `shared/ui` (`TimeField`, labels, helpers) and `shared/testing` (`provideUiTesting`). Before copying code from another feature, move it to `shared/` instead.
- When a feature needs data owned by another feature, define a **port** (abstract class) in `core/`, implement it in the owning feature's `application/` layer and bind it in `app.config.ts` (see `core/opening-hours.ts`). Never import one feature from another.
- Feature state shared by several components lives in an injectable in `application/` (signals), provided in the feature's route `providers`; initial data comes from an injection token so tests can replace it.
- No `any`. Model API shapes and domain concepts with explicit types.
- Use **signals** for state, `input()` / `output()` / `computed()` / `effect()` sparingly, `inject()` instead of constructor injection, built-in control flow (`@if`, `@for` with `track`), `ChangeDetectionStrategy.OnPush`.
- Standalone components only; no NgModules.
- UI: ng-zorro-antd components only. Import each `NzXxxModule`/component individually (tree-shaking). Do not add another UI library.
- Money: integer minor units. Time: UTC in storage/API, venue timezone in UI (⚠ confirm in SPEC.md).

## UI and theming

- UI text is in Spanish and lives in templates; code stays English.
- Brand `#001f61`, page background `#e4e8f2`, Noto Sans. Never hardcode these in components: change them only through the Less variables in `src/styles.less` (see SPEC.md §7.1).
- Use ng-zorro-antd for every control (inputs, selects, tables, buttons, cards). Cards use `nz-card` with `nzTitle`; the blue header comes from the theme.
- When a page uses a new ng-zorro component, add its `.../style/entry.less` import to `src/styles.less`; do not import the whole library stylesheet.
- Register each Ant icon you use in `provideNzIcons` in `app.config.ts`.
- Navigation icons are **custom SVGs drawn for the project**, never stock Ant icons: 24×24 viewBox, two-tone in the brand blue (solid + `fill-opacity` tint), painted only with `currentColor` (color comes from CSS). Define them in `layout/sidebar/nav-icons.ts`; every new nav link gets its own icon, and `nav-icons.spec.ts` enforces the rules.
- In component styles use `var(--brand-color)`, `var(--brand-tint)` and `var(--page-background)` instead of hex values.
- Sidebar behavior (push on desktop, overlay below 992 px) is described in SPEC.md §7.1; keep tests for both modes when changing it.

## Code style

- Prettier is the formatter (`.prettierrc`): 100 cols, single quotes. Run it; do not hand-format.
- TypeScript `strict` stays on. No `any`, no non-null `!`, no `@ts-ignore` / `@ts-expect-error`, no `eslint-disable`.
- One class/component/service/function-group per file.
- Match the surrounding code; don't refactor unrelated code in the same change.

## No comments

- **Do not write comments in code you create or edit.** None: no `//`, `/* */`, JSDoc, `<!-- -->` in templates, `TODO`/`FIXME`, section banners, or commented-out code.
- If code needs a comment to be understood, fix the code: rename, extract a function, introduce a named constant or type.
- Do not delete comments that already exist in files you did not write unless asked, and do not add to them.
- Generated files from the CLI/schematics are left as generated.
- Explanations belong in the chat reply, commit message, SPEC.md or this file — not in the code.

## Clean code

- **Names carry the meaning.** Intention-revealing, specific, pronounceable. A reader should not need a comment, a lookup or the surrounding code to understand a name.
- **Small functions that do one thing.** Aim for ≤ 20 lines and one level of abstraction per function. Extract when a block needs a name.
- **Few parameters.** ≤ 3. Beyond that pass a typed object. No boolean flag parameters — split into two functions.
- **Shallow nesting.** ≤ 2 levels. Use guard clauses and early returns; avoid `else` after `return`.
- **No magic values.** Numbers and strings with meaning become named constants, enums or union types.
- **Single Responsibility.** A class/function has one reason to change. Depend on abstractions (ports), not concretions (Dependency Inversion); inject dependencies with `inject()`.
- **Command–query separation.** A function either changes state or returns a value, not both.
- **Prefer immutability.** `readonly`, `const`, spread/`map` over mutation. Pure functions where possible.
- **Make illegal states unrepresentable.** Discriminated unions and value objects over loose strings and optional fields.
- **Fail explicitly.** Throw typed domain errors; do not return `null`/`undefined`/error codes to signal failure; do not swallow exceptions.
- **No duplication, no speculation.** Extract on the third repetition (rule of three); do not build abstractions "just in case" (YAGNI). Delete dead code instead of keeping it.
- **Law of Demeter.** Avoid long chains (`a.b.c.d`); expose what the caller needs.
- **Consistency over cleverness.** Plain, boring code beats clever one-liners.

## Testing rules (mandatory)

Every feature or bug fix ships with tests in the same change. Three levels:

1. **Unit** (Vitest) — `domain` rules, use cases, mappers, pipes, component logic. All business rules (overlap, availability, pricing, cancellation) need exhaustive cases incl. edge cases (midnight, DST, boundaries, zero/negative). Use cases are tested against in-memory fake repositories implementing the port, not mocks of internals.
2. **Integration** (Vitest + `TestBed`) — `infrastructure` repositories against `provideHttpClientTesting`; `presentation` pages with their template, child components and router, wired to fake repositories. Cover happy path **and** error/empty/loading states per feature.
3. **Performance** — keep bundle budgets in `angular.json` green; add Vitest `bench` for hot pure logic (availability computation, grid building); Lighthouse CI for page-level metrics. Targets in SPEC.md §8.2. A change that regresses a budget or benchmark must say so and justify it.

E2E (Playwright, TBD) covers the critical journeys in SPEC.md §8.1 once the tooling is confirmed.

Conventions:

- Test file next to the source: `booking-api.spec.ts`. Benchmarks: `*.bench.ts`.
- Test names in English, behavior-style: `it('rejects a booking that overlaps an existing one')`.
- Arrange / Act / Assert. One behavior per test. No logic (loops/ifs) in tests.
- Test behavior through the public API / DOM, not private internals.
- No real network, no real clock: mock HTTP, use fake timers for time-dependent code.
- Use small builders/factories for test data (`aBooking({ status: 'cancelled' })`) and in-memory fake repositories, shared in a `testing/` folder. Tests contain no comments either.
- Don't skip or delete a failing test to make the build pass — fix the cause or ask.

## Working agreements

- Migration source of truth is the legacy system until SPEC.md says otherwise. When legacy behavior is unclear, ask; record resolved decisions in SPEC.md §10.
- Prefer the smallest change that solves the task. Don't add features, abstractions or dependencies that weren't asked for.
- Adding a dependency requires a reason in your summary (size, maintenance, alternatives).
- Never commit secrets, `.env` files, or `dist/`.
- Commits: small, imperative English subject (`Add overlap check to booking rules`). Do not commit or push unless asked.
- Keep SPEC.md and this file up to date when a rule or decision changes.
