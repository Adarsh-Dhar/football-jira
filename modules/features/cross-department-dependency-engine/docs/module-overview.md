# Module overview

**cross department dependency engine** (`cross-department-dependency-engine`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/cross-department-dependency-engine`.

## Responsibilities

- EventTypes domain (`event-types` routes, backed by `dep_event_types`)
- DependencyRules domain (`dependency-rules` routes, backed by `dep_dependency_rules`)
- Dependencies domain (`dependencies` routes, backed by `dep_dependencies`)
- Occurrences domain (`occurrences` routes, backed by `dep_occurrences`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `event-types` | `event-types` | 4 endpoints |
| `dependency-rules` | `dependency-rules` | 4 endpoints |
| `dependencies` | `dependencies` | 5 endpoints |
| `occurrences` | `occurrences` | 4 endpoints |

## Data

4 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `dep_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createDepJobSystem`.
