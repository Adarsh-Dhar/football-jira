# Module overview

**recruitment scouting talent identification** (`recruitment-scouting-talent-identification`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/recruitment-scouting-talent-identification`.

## Responsibilities

- ScoutingAssignments domain (`scouting-assignments` routes, backed by `recruit_scouting_assignments`)
- Targets domain (`targets` routes, backed by `recruit_targets`)
- ScoutingReports domain (`scouting-reports` routes, backed by `recruit_scouting_reports`)
- Shortlists domain (`shortlists` routes, backed by `recruit_shortlists`)
- Meetings domain (`meetings` routes, backed by `recruit_meetings`)
- Approvals domain (`approvals` routes, backed by `recruit_approvals`)
- Trials domain (`trials` routes, backed by `recruit_trials`)
- DueDiligence domain (`due-diligence` routes, backed by `recruit_due_diligence`)
- MedicalRequests domain (`medical-requests` routes, backed by `recruit_medical_requests`)
- Reports domain (`reports` routes, backed by `recruit_reports`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `scouting-assignments` | `scouting-assignments` | 5 endpoints |
| `targets` | `targets` | 4 endpoints |
| `scouting-reports` | `scouting-reports` | 5 endpoints |
| `shortlists` | `shortlists` | 4 endpoints |
| `meetings` | `meetings` | 4 endpoints |
| `approvals` | `approvals` | 6 endpoints |
| `trials` | `trials` | 4 endpoints |
| `due-diligence` | `due-diligence` | 4 endpoints |
| `medical-requests` | `medical-requests` | 4 endpoints |
| `reports` | `reports` | 4 endpoints |

## Data

10 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `recruit_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createRecruitJobSystem`.
