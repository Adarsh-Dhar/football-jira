# Module overview

**club ethics conduct compliance** (`club-ethics-conduct-compliance`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/club-ethics-conduct-compliance`.

## Responsibilities

- Policies domain (`policies` routes, backed by `ethics_policies`)
- Acknowledgements domain (`acknowledgements` routes, backed by `ethics_acknowledgements`)
- Declarations domain (`declarations` routes, backed by `ethics_declarations`)
- GiftsHospitality domain (`gifts-hospitality` routes, backed by `ethics_gifts_hospitality`)
- WhistleblowingReports domain (`whistleblowing-reports` routes, backed by `ethics_whistleblowing_reports`)
- Investigations domain (`investigations` routes, backed by `ethics_investigations`)
- SafeguardingCases domain (`safeguarding-cases` routes, backed by `ethics_safeguarding_cases`)
- IntegrityReports domain (`integrity-reports` routes, backed by `ethics_integrity_reports`)
- TrainingCourses domain (`training-courses` routes, backed by `ethics_training_courses`)
- TrainingCompletions domain (`training-completions` routes, backed by `ethics_training_completions`)
- Audits domain (`audits` routes, backed by `ethics_audits`)
- AuditActions domain (`audit-actions` routes, backed by `ethics_audit_actions`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `policies` | `policies` | 6 endpoints |
| `acknowledgements` | `acknowledgements` | 4 endpoints |
| `declarations` | `declarations` | 4 endpoints |
| `gifts-hospitality` | `gifts-hospitality` | 6 endpoints |
| `whistleblowing-reports` | `whistleblowing-reports` | 4 endpoints |
| `investigations` | `investigations` | 4 endpoints |
| `safeguarding-cases` | `safeguarding-cases` | 4 endpoints |
| `integrity-reports` | `integrity-reports` | 4 endpoints |
| `training-courses` | `training-courses` | 4 endpoints |
| `training-completions` | `training-completions` | 4 endpoints |
| `audits` | `audits` | 4 endpoints |
| `audit-actions` | `audit-actions` | 4 endpoints |

## Data

12 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `ethics_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createEthicsJobSystem`.
