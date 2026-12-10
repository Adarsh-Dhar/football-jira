# Module overview

**communication internal collaboration** (`communication-internal-collaboration`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/communication-internal-collaboration`.

## Responsibilities

- MessageThreads domain (`message-threads` routes, backed by `comms_message_threads`)
- Announcements domain (`announcements` routes, backed by `comms_announcements`)
- Meetings domain (`meetings` routes, backed by `comms_meetings`)
- ActionItems domain (`action-items` routes, backed by `comms_action_items`)
- SharedDocuments domain (`shared-documents` routes, backed by `comms_shared_documents`)
- Escalations domain (`escalations` routes, backed by `comms_escalations`)
- Acknowledgements domain (`acknowledgements` routes, backed by `comms_acknowledgements`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `message-threads` | `message-threads` | 4 endpoints |
| `announcements` | `announcements` | 6 endpoints |
| `meetings` | `meetings` | 4 endpoints |
| `action-items` | `action-items` | 5 endpoints |
| `shared-documents` | `shared-documents` | 4 endpoints |
| `escalations` | `escalations` | 5 endpoints |
| `acknowledgements` | `acknowledgements` | 5 endpoints |

## Data

7 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `comms_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createCommsJobSystem`.
