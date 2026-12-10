# Module overview

**injury management rehabilitation** (`injury-management-rehabilitation`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/injury-management-rehabilitation`.

## Responsibilities

- Injuries domain (`injuries` routes, backed by `injury_injuries`)
- Assessments domain (`assessments` routes, backed by `injury_assessments`)
- TreatmentPlans domain (`treatment-plans` routes, backed by `injury_treatment_plans`)
- RehabPlans domain (`rehab-plans` routes, backed by `injury_rehab_plans`)
- RehabSessions domain (`rehab-sessions` routes, backed by `injury_rehab_sessions`)
- Milestones domain (`milestones` routes, backed by `injury_milestones`)
- TrainingRestrictions domain (`training-restrictions` routes, backed by `injury_training_restrictions`)
- Availability domain (`availability` routes, backed by `injury_availability`)
- ReturnToTraining domain (`return-to-training` routes, backed by `injury_return_to_training`)
- Clearances domain (`clearances` routes, backed by `injury_clearances`)
- StaffAssignments domain (`staff-assignments` routes, backed by `injury_staff_assignments`)
- Reports domain (`reports` routes, backed by `injury_reports`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `injuries` | `injuries` | 4 endpoints |
| `assessments` | `assessments` | 4 endpoints |
| `treatment-plans` | `treatment-plans` | 4 endpoints |
| `rehab-plans` | `rehab-plans` | 4 endpoints |
| `rehab-sessions` | `rehab-sessions` | 4 endpoints |
| `milestones` | `milestones` | 4 endpoints |
| `training-restrictions` | `training-restrictions` | 4 endpoints |
| `availability` | `availability` | 4 endpoints |
| `return-to-training` | `return-to-training` | 4 endpoints |
| `clearances` | `clearances` | 6 endpoints |
| `staff-assignments` | `staff-assignments` | 4 endpoints |
| `reports` | `reports` | 4 endpoints |

## Data

13 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `injury_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createInjuryJobSystem`.
