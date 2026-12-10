# Module overview

**player discipline fines behaviour management** (`player-discipline-fines-behaviour-management`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/player-discipline-fines-behaviour-management`.

## Responsibilities

- Policies domain (`policies` routes, backed by `disc_policies`)
- Categories domain (`categories` routes, backed by `disc_categories`)
- Incidents domain (`incidents` routes, backed by `disc_incidents`)
- Sanctions domain (`sanctions` routes, backed by `disc_sanctions`)
- SanctionNotifications domain (`sanction-notifications` routes, backed by `disc_sanction_notifications`)
- Appeals domain (`appeals` routes, backed by `disc_appeals`)
- Exemptions domain (`exemptions` routes, backed by `disc_exemptions`)
- FineFundEntries domain (`fine-fund-entries` routes, backed by `disc_fine_fund_entries`)
- Reports domain (`reports` routes, backed by `disc_reports`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `policies` | `policies` | 6 endpoints |
| `categories` | `categories` | 4 endpoints |
| `incidents` | `incidents` | 4 endpoints |
| `sanctions` | `sanctions` | 6 endpoints |
| `sanction-notifications` | `sanction-notifications` | 4 endpoints |
| `appeals` | `appeals` | 6 endpoints |
| `exemptions` | `exemptions` | 6 endpoints |
| `fine-fund-entries` | `fine-fund-entries` | 4 endpoints |
| `reports` | `reports` | 4 endpoints |

## Data

9 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `disc_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createDiscJobSystem`.
