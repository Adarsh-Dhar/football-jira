# Module overview

**ai football operations intelligence** (`ai-football-operations-intelligence`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/ai-football-operations-intelligence`.

## Responsibilities

- Agents domain (`agents` routes, backed by `aiops_agents`)
- Queries domain (`queries` routes, backed by `aiops_queries`)
- Suggestions domain (`suggestions` routes, backed by `aiops_suggestions`)
- Briefings domain (`briefings` routes, backed by `aiops_briefings`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `agents` | `agents` | 4 endpoints |
| `queries` | `queries` | 4 endpoints |
| `suggestions` | `suggestions` | 6 endpoints |
| `briefings` | `briefings` | 4 endpoints |

## Data

4 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `aiops_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createAiopsJobSystem`.
