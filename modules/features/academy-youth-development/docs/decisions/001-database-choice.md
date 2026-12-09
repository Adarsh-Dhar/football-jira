# ADR 001 — Database Choice

## Status

**Pending decision.**

## Context

The module needs a relational store for ~33 tables (players,
guardians, teams, training, development, trials, registrations,
contracts, pathways, safeguarding, documents, events,
notifications, audit, outbox, idempotency, reference data).

`modules/package.json` currently has **no database driver or ORM**
installed — only express, zod and AWS/Google SDKs.

## Options

| Option | Pros | Cons |
| ------ | ---- | ---- |
| PostgreSQL + Drizzle | Lightweight, SQL-first, fits `SqlClient` surface | Younger ecosystem |
| PostgreSQL + Prisma | Mature migrations, generated types | Heavier, own migration DSL |
| Supabase | Hosted PG + auth/storage | Vendor coupling |
| `pg` driver raw | Zero ORM overhead | Manual mapping everywhere |

## Interim design

`database/` is driver-neutral:

- `SqlClient` interface (`query(text, params)`).
- `DatabaseClient` wraps and normalises errors.
- `configureDatabase(factory)` injects the connection.
- `withTransaction()` supports both native transaction clients
  and BEGIN/COMMIT fallback.
- Migrations are plain SQL strings — portable across drivers.

## Decision needed

Choose the driver, add the dependency, implement the connection
factory, and generate row types into `database.types.ts`.
