# Module overview

**contracts transfers registration** (`contracts-transfers-registration`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/contracts-transfers-registration`.

## Responsibilities

- Contracts domain (`contracts` routes, backed by `ctr_contracts`)
- Renewals domain (`renewals` routes, backed by `ctr_renewals`)
- Loans domain (`loans` routes, backed by `ctr_loans`)
- Transfers domain (`transfers` routes, backed by `ctr_transfers`)
- Registrations domain (`registrations` routes, backed by `ctr_registrations`)
- TransferWindows domain (`transfer-windows` routes, backed by `ctr_transfer_windows`)
- Agents domain (`agents` routes, backed by `ctr_agents`)
- Obligations domain (`obligations` routes, backed by `ctr_obligations`)
- WorkPermits domain (`work-permits` routes, backed by `ctr_work_permits`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `contracts` | `contracts` | 5 endpoints |
| `renewals` | `renewals` | 4 endpoints |
| `loans` | `loans` | 4 endpoints |
| `transfers` | `transfers` | 5 endpoints |
| `registrations` | `registrations` | 5 endpoints |
| `transfer-windows` | `transfer-windows` | 4 endpoints |
| `agents` | `agents` | 4 endpoints |
| `obligations` | `obligations` | 4 endpoints |
| `work-permits` | `work-permits` | 4 endpoints |

## Data

9 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `ctr_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createCtrJobSystem`.
