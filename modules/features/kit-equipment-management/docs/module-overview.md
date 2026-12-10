# Module overview

**kit equipment management** (`kit-equipment-management`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/kit-equipment-management`.

## Responsibilities

- Items domain (`items` routes, backed by `kit_items`)
- StockLevels domain (`stock-levels` routes, backed by `kit_stock_levels`)
- Issues domain (`issues` routes, backed by `kit_issues`)
- MatchdayKitPlans domain (`matchday-kit-plans` routes, backed by `kit_matchday_kit_plans`)
- ReadinessChecklists domain (`readiness-checklists` routes, backed by `kit_readiness_checklists`)
- LaundryBatches domain (`laundry-batches` routes, backed by `kit_laundry_batches`)
- Repairs domain (`repairs` routes, backed by `kit_repairs`)
- Orders domain (`orders` routes, backed by `kit_orders`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `items` | `items` | 4 endpoints |
| `stock-levels` | `stock-levels` | 4 endpoints |
| `issues` | `issues` | 4 endpoints |
| `matchday-kit-plans` | `matchday-kit-plans` | 4 endpoints |
| `readiness-checklists` | `readiness-checklists` | 4 endpoints |
| `laundry-batches` | `laundry-batches` | 4 endpoints |
| `repairs` | `repairs` | 4 endpoints |
| `orders` | `orders` | 6 endpoints |

## Data

8 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `kit_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createKitJobSystem`.
