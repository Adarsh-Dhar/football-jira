# Module overview

**medical performance coordination** (`medical-performance-coordination`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/medical-performance-coordination`.

## Responsibilities

- Appointments domain (`appointments` routes, backed by `medp_appointments`)
- StaffRosters domain (`staff-rosters` routes, backed by `medp_staff_rosters`)
- AvailabilityFeed domain (`availability-feed` routes, backed by `medp_availability_feed`)
- ClearanceRequests domain (`clearance-requests` routes, backed by `medp_clearance_requests`)
- ScreeningSchedules domain (`screening-schedules` routes, backed by `medp_screening_schedules`)
- MatchdayCover domain (`matchday-cover` routes, backed by `medp_matchday_cover`)
- TreatmentRooms domain (`treatment-rooms` routes, backed by `medp_treatment_rooms`)
- Supplies domain (`supplies` routes, backed by `medp_supplies`)
- SystemLinks domain (`system-links` routes, backed by `medp_system_links`)
- CoordinationTasks domain (`coordination-tasks` routes, backed by `medp_coordination_tasks`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `appointments` | `appointments` | 4 endpoints |
| `staff-rosters` | `staff-rosters` | 4 endpoints |
| `availability-feed` | `availability-feed` | 4 endpoints |
| `clearance-requests` | `clearance-requests` | 6 endpoints |
| `screening-schedules` | `screening-schedules` | 4 endpoints |
| `matchday-cover` | `matchday-cover` | 4 endpoints |
| `treatment-rooms` | `treatment-rooms` | 4 endpoints |
| `supplies` | `supplies` | 4 endpoints |
| `system-links` | `system-links` | 4 endpoints |
| `coordination-tasks` | `coordination-tasks` | 4 endpoints |

## Data

11 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `medp_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createMedpJobSystem`.
