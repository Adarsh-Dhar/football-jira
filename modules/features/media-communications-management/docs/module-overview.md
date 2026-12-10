# Module overview

**media communications management** (`media-communications-management`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/media-communications-management`.

## Responsibilities

- MediaRequests domain (`media-requests` routes, backed by `media_media_requests`)
- PressConferences domain (`press-conferences` routes, backed by `media_press_conferences`)
- Accreditations domain (`accreditations` routes, backed by `media_accreditations`)
- Statements domain (`statements` routes, backed by `media_statements`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `media-requests` | `media-requests` | 5 endpoints |
| `press-conferences` | `press-conferences` | 4 endpoints |
| `accreditations` | `accreditations` | 5 endpoints |
| `statements` | `statements` | 5 endpoints |

## Data

4 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `media_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createMediaJobSystem`.
