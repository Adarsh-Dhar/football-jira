# Module overview

**media marketing club communications** (`media-marketing-club-communications`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/media-marketing-club-communications`.

## Responsibilities

- ContentItems domain (`content-items` routes, backed by `mktg_content_items`)
- CalendarEntries domain (`calendar-entries` routes, backed by `mktg_calendar_entries`)
- Campaigns domain (`campaigns` routes, backed by `mktg_campaigns`)
- Interviews domain (`interviews` routes, backed by `mktg_interviews`)
- ProductionRequests domain (`production-requests` routes, backed by `mktg_production_requests`)
- Approvals domain (`approvals` routes, backed by `mktg_approvals`)
- CrisisCases domain (`crisis-cases` routes, backed by `mktg_crisis_cases`)
- PerformanceReports domain (`performance-reports` routes, backed by `mktg_performance_reports`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `content-items` | `content-items` | 6 endpoints |
| `calendar-entries` | `calendar-entries` | 4 endpoints |
| `campaigns` | `campaigns` | 5 endpoints |
| `interviews` | `interviews` | 4 endpoints |
| `production-requests` | `production-requests` | 4 endpoints |
| `approvals` | `approvals` | 6 endpoints |
| `crisis-cases` | `crisis-cases` | 5 endpoints |
| `performance-reports` | `performance-reports` | 4 endpoints |

## Data

8 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `mktg_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createMktgJobSystem`.
