# ADR 001 — Database Choice

## Status

**Accepted.** One PostgreSQL 16 database for the whole modules backend,
accessed with the `pg` driver and raw SQL.

## Context

The backend is 40 modules with about 440 tables, all written as SQL
migrations (CHECK constraints, partial and unique indexes included).
The Academy repositories already speak SQL through the driver-neutral
`SqlClient` / `TransactionalClient` surface. Tenant isolation by
`club_id` is a hard requirement.

## Decision

| Concern | Choice |
| ------- | ------ |
| Database | One PostgreSQL 16 instance, one schema (`public`), Docker locally, managed Postgres in production |
| Driver | `pg` with a connection pool (`shared/database`), plugged into the existing `configureDatabase()` hook |
| Migrations | Own runner (`modules/db`): reads every module's `migrations` array, ledger table `schema_migrations (module, id)`, advisory lock, per-migration transaction, `up` / `down` / `status` / `check` / `reset` |
| Tenant isolation | Repositories keep filtering on `club_id`; **row-level security** enforces it again in Postgres, using `app.club_id` set per transaction from the request's `AsyncLocalStorage` context |
| Roles | `matchday_owner` owns the schema and runs migrations; `matchday_app` is what the app connects as (no superuser, no `BYPASSRLS`, cannot alter the schema) |

## Why not an ORM

- The schema already exists as SQL. Prisma or Drizzle would need it
  re-modelled and cannot express CHECK constraints or partial indexes,
  so those would stay in raw SQL anyway: two sources of truth.
- The repositories (~1,250 lines) are raw SQL and would need rewriting.
- RLS needs `set_config(...)` on the same connection as the query,
  which is a few lines with `pg` and awkward behind an ORM's connection
  management.

Optional later: Kysely or `prisma db pull` purely to generate row
types from the live database. Neither replaces SQL migrations.

## Consequences

- Foreign keys cross module boundaries only to shared records
  (clubs, players, staff, fixtures, departments). Add the owning module
  to `REFERENCE_OWNERS` in `db/registry.ts` before referencing it.
- Every table needs a `club_id uuid` column; the runner secures it
  automatically after each `up`. A nullable `club_id` is hidden from the
  app role unless the table is listed in `GLOBAL_READABLE_TABLES`
  (`db/rls.ts`).
- Code outside a request (outbox relay, jobs) has no club context and
  sees no tenant rows as the app role. Wrap each unit of work in
  `runWithClubContext(clubId, ...)`, or give the worker its own
  tightly controlled role.
- Never edit an applied migration; the runner detects it. Add a new one.
