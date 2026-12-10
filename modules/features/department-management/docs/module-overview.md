# Module overview

**department management** (`department-management`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/department-management`.

## Responsibilities

- Departments domain (`departments` routes, backed by `dept_departments`)
- Members domain (`members` routes, backed by `dept_members`)
- Responsibilities domain (`responsibilities` routes, backed by `dept_responsibilities`)
- Objectives domain (`objectives` routes, backed by `dept_objectives`)
- CrossDepartmentRequests domain (`cross-department-requests` routes, backed by `dept_cross_department_requests`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `departments` | `departments` | 4 endpoints |
| `members` | `members` | 4 endpoints |
| `responsibilities` | `responsibilities` | 4 endpoints |
| `objectives` | `objectives` | 4 endpoints |
| `cross-department-requests` | `cross-department-requests` | 4 endpoints |

## Data

6 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `dept_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createDeptJobSystem`.
