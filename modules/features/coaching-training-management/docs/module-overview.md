# Module overview

**coaching training management** (`coaching-training-management`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/coaching-training-management`.

## Responsibilities

- Sessions domain (`sessions` routes, backed by `coach_sessions`)
- SessionPlans domain (`session-plans` routes, backed by `coach_session_plans`)
- Drills domain (`drills` routes, backed by `coach_drills`)
- Attendance domain (`attendance` routes, backed by `coach_attendance`)
- TrainingGroups domain (`training-groups` routes, backed by `coach_training_groups`)
- CoachAssignments domain (`coach-assignments` routes, backed by `coach_coach_assignments`)
- DevelopmentObjectives domain (`development-objectives` routes, backed by `coach_development_objectives`)
- TrainingProgrammes domain (`training-programmes` routes, backed by `coach_training_programmes`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `sessions` | `sessions` | 4 endpoints |
| `session-plans` | `session-plans` | 6 endpoints |
| `drills` | `drills` | 4 endpoints |
| `attendance` | `attendance` | 4 endpoints |
| `training-groups` | `training-groups` | 4 endpoints |
| `coach-assignments` | `coach-assignments` | 4 endpoints |
| `development-objectives` | `development-objectives` | 4 endpoints |
| `training-programmes` | `training-programmes` | 4 endpoints |

## Data

9 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `coach_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createCoachJobSystem`.
