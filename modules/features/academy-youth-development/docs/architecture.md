# Architecture

## Module layout

```
academy-youth-development/
├── config/          # env validation + typed configuration
├── controllers/     # HTTP handlers (currently pending() stubs)
├── database/        # driver-neutral client, migrations, seeds
├── docs/            # this documentation
├── errors/          # HttpError base, stable codes, domain factories
├── events/          # domain events, registry, outbox, handlers
├── integrations/    # provider ports and clients (Atlassian, Postmark,
│                    # Twilio, Google, Microsoft, Firebase, S3, DocuSign,
│                    # Stripe, Sportmonks, VEO)
├── jobs/            # scheduled/background job system
├── middleware/      # auth, club context, authorization, validation,
│                    # audit, rate limit, idempotency, error handling
├── policies/        # permission catalogue
├── repositories/    # data access (not yet implemented)
├── routes/          # 17 domain routers + index
├── schemas/         # zod request/response schemas per domain
├── services/        # business logic (not yet implemented)
├── tests/           # unit / integration / fixtures
├── types/           # shared types
└── utils/           # date, file, format, security, report helpers
```

## Request flow

1. `index.ts` mounts `routes/` at the module prefix, then `notFound`
   and `errorHandler`.
2. Each domain router applies, per route: `authenticate()` →
   `requireClubContext()` → `requirePermission()` /
   `requireAnyPermission()` → access checks (player/guardian/consent)
   → `validateBody/Query/Params` → `auditAccess`/`auditMutation` →
   controller.
3. Controllers call services (planned); services call repositories;
   repositories use `database/` (`SqlClient` surface).
4. Failures become `HttpError` (or Zod/Integration errors) and are
   normalised by `middleware/error-handler.ts` into
   `{ error, code, details?, requestId? }`.

## Key design patterns

- **Dependency injection at startup.** Token verification,
  authorization, club access, player/guardian access, consent checks,
  audit writing, idempotency storage and the database connection are
  all registered via `configure*()` functions — the module never
  hard-codes providers.
- **Stable error codes.** `errors/error-codes.ts` defines
  `ACADEMY_*` codes; `error-catalogue.ts` maps them to HTTP status;
  domain files expose factory helpers.
- **Driver-neutral database.** `database/` defines `SqlClient`,
  `DatabaseClient`, `withTransaction()` and an ordered `migrations`
  list. The concrete driver is injected via `configureDatabase()`.
- **Outbox events.** Domain events are recorded to `event_outbox`
  (migration 030) and dispatched by `events/event-dispatcher.ts`.
- **Idempotency.** `middleware/idempotency.ts` backed by
  `idempotency_records` for mutating endpoints.

## Current implementation status

- Routes, schemas, middleware, policies, events, jobs, integrations
  and utils are implemented.
- Controllers are `pending()` stubs returning 501 until services land.
- `services/` and `repositories/` are empty — business logic is the
  next build phase.
- No database driver is installed yet; see
  `decisions/001-database-choice.md`.
