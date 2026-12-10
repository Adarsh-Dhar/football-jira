# Module overview

**staff management human resources** (`staff-management-human-resources`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/staff-management-human-resources`.

## Responsibilities

- Staff domain (`staff` routes, backed by `hr_staff`)
- Contracts domain (`contracts` routes, backed by `hr_contracts`)
- LeaveRequests domain (`leave-requests` routes, backed by `hr_leave_requests`)
- Shifts domain (`shifts` routes, backed by `hr_shifts`)
- TrainingRecords domain (`training-records` routes, backed by `hr_training_records`)
- PerformanceReviews domain (`performance-reviews` routes, backed by `hr_performance_reviews`)
- Feedback domain (`feedback` routes, backed by `hr_feedback`)
- Grievances domain (`grievances` routes, backed by `hr_grievances`)
- DisciplinaryCases domain (`disciplinary-cases` routes, backed by `hr_disciplinary_cases`)
- OnboardingTasks domain (`onboarding-tasks` routes, backed by `hr_onboarding_tasks`)
- OffboardingTasks domain (`offboarding-tasks` routes, backed by `hr_offboarding_tasks`)
- DepartmentTransfers domain (`department-transfers` routes, backed by `hr_department_transfers`)
- Documents domain (`documents` routes, backed by `hr_documents`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `staff` | `staff` | 4 endpoints |
| `contracts` | `contracts` | 4 endpoints |
| `leave-requests` | `leave-requests` | 6 endpoints |
| `shifts` | `shifts` | 4 endpoints |
| `training-records` | `training-records` | 4 endpoints |
| `performance-reviews` | `performance-reviews` | 4 endpoints |
| `feedback` | `feedback` | 4 endpoints |
| `grievances` | `grievances` | 4 endpoints |
| `disciplinary-cases` | `disciplinary-cases` | 4 endpoints |
| `onboarding-tasks` | `onboarding-tasks` | 4 endpoints |
| `offboarding-tasks` | `offboarding-tasks` | 4 endpoints |
| `department-transfers` | `department-transfers` | 6 endpoints |
| `documents` | `documents` | 4 endpoints |

## Data

13 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `hr_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createHrJobSystem`.
