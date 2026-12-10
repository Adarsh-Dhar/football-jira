# Module overview

**club events hospitality community engagement** (`club-events-hospitality-community-engagement`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/club-events-hospitality-community-engagement`.

## Responsibilities

- Events domain (`events` routes, backed by `cevent_events`)
- Registrations domain (`registrations` routes, backed by `cevent_registrations`)
- Guests domain (`guests` routes, backed by `cevent_guests`)
- Appearances domain (`appearances` routes, backed by `cevent_appearances`)
- HospitalityPackages domain (`hospitality-packages` routes, backed by `cevent_hospitality_packages`)
- Partners domain (`partners` routes, backed by `cevent_partners`)
- Expenditure domain (`expenditure` routes, backed by `cevent_expenditure`)
- EventReports domain (`event-reports` routes, backed by `cevent_event_reports`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `events` | `events` | 4 endpoints |
| `registrations` | `registrations` | 4 endpoints |
| `guests` | `guests` | 4 endpoints |
| `appearances` | `appearances` | 6 endpoints |
| `hospitality-packages` | `hospitality-packages` | 4 endpoints |
| `partners` | `partners` | 4 endpoints |
| `expenditure` | `expenditure` | 4 endpoints |
| `event-reports` | `event-reports` | 4 endpoints |

## Data

8 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `cevent_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createCeventJobSystem`.
