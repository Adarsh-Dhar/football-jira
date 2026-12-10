# Module overview

**matchday operations incident centre** (`matchday-operations-incident-centre`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/matchday-operations-incident-centre`.

## Responsibilities

- MatchdayPlans domain (`matchday-plans` routes, backed by `mday_matchday_plans`)
- ChecklistItems domain (`checklist-items` routes, backed by `mday_checklist_items`)
- Incidents domain (`incidents` routes, backed by `mday_incidents`)
- EmergencyProcedures domain (`emergency-procedures` routes, backed by `mday_emergency_procedures`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `matchday-plans` | `matchday-plans` | 5 endpoints |
| `checklist-items` | `checklist-items` | 5 endpoints |
| `incidents` | `incidents` | 5 endpoints |
| `emergency-procedures` | `emergency-procedures` | 5 endpoints |

## Data

4 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `mday_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createMdayJobSystem`.
