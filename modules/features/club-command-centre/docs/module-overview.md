# Module overview

**club command centre** (`club-command-centre`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/club-command-centre`.

## Responsibilities

- Briefings domain (`briefings` routes, backed by `cmd_briefings`)
- CalendarEvents domain (`calendar-events` routes, backed by `cmd_calendar_events`)
- Notifications domain (`notifications` routes, backed by `cmd_notifications`)
- Kpis domain (`kpis` routes, backed by `cmd_kpis`)
- Widgets domain (`widgets` routes, backed by `cmd_widgets`)
- Reports domain (`reports` routes, backed by `cmd_reports`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `briefings` | `briefings` | 4 endpoints |
| `calendar-events` | `calendar-events` | 4 endpoints |
| `notifications` | `notifications` | 4 endpoints |
| `kpis` | `kpis` | 4 endpoints |
| `widgets` | `widgets` | 4 endpoints |
| `reports` | `reports` | 4 endpoints |

## Data

7 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `cmd_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createCmdJobSystem`.
