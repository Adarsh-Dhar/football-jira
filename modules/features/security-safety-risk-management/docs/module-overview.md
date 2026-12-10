# Module overview

**security safety risk management** (`security-safety-risk-management`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/security-safety-risk-management`.

## Responsibilities

- AccessPasses domain (`access-passes` routes, backed by `sec_access_passes`)
- Visitors domain (`visitors` routes, backed by `sec_visitors`)
- SecurityPlans domain (`security-plans` routes, backed by `sec_security_plans`)
- Incidents domain (`incidents` routes, backed by `sec_incidents`)
- Inspections domain (`inspections` routes, backed by `sec_inspections`)
- Procedures domain (`procedures` routes, backed by `sec_procedures`)
- Risks domain (`risks` routes, backed by `sec_risks`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `access-passes` | `access-passes` | 5 endpoints |
| `visitors` | `visitors` | 4 endpoints |
| `security-plans` | `security-plans` | 5 endpoints |
| `incidents` | `incidents` | 5 endpoints |
| `inspections` | `inspections` | 4 endpoints |
| `procedures` | `procedures` | 5 endpoints |
| `risks` | `risks` | 4 endpoints |

## Data

7 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `sec_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createSecJobSystem`.
