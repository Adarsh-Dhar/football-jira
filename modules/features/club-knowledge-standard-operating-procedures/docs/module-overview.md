# Module overview

**club knowledge standard operating procedures** (`club-knowledge-standard-operating-procedures`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/club-knowledge-standard-operating-procedures`.

## Responsibilities

- Documents domain (`documents` routes, backed by `sop_documents`)
- DocumentVersions domain (`document-versions` routes, backed by `sop_document_versions`)
- Procedures domain (`procedures` routes, backed by `sop_procedures`)
- Checklists domain (`checklists` routes, backed by `sop_checklists`)
- Templates domain (`templates` routes, backed by `sop_templates`)
- Acknowledgements domain (`acknowledgements` routes, backed by `sop_acknowledgements`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `documents` | `documents` | 6 endpoints |
| `document-versions` | `document-versions` | 4 endpoints |
| `procedures` | `procedures` | 6 endpoints |
| `checklists` | `checklists` | 4 endpoints |
| `templates` | `templates` | 4 endpoints |
| `acknowledgements` | `acknowledgements` | 4 endpoints |

## Data

6 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `sop_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createSopJobSystem`.
