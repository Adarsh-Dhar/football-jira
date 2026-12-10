# Module overview

**facilities infrastructure maintenance** (`facilities-infrastructure-maintenance`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/facilities-infrastructure-maintenance`.

## Responsibilities

- Facilities domain (`facilities` routes, backed by `fac_facilities`)
- Bookings domain (`bookings` routes, backed by `fac_bookings`)
- RepairRequests domain (`repair-requests` routes, backed by `fac_repair_requests`)
- MaintenanceSchedules domain (`maintenance-schedules` routes, backed by `fac_maintenance_schedules`)
- Inspections domain (`inspections` routes, backed by `fac_inspections`)
- Assets domain (`assets` routes, backed by `fac_assets`)
- Contractors domain (`contractors` routes, backed by `fac_contractors`)
- Incidents domain (`incidents` routes, backed by `fac_incidents`)
- CleaningSchedules domain (`cleaning-schedules` routes, backed by `fac_cleaning_schedules`)
- Vehicles domain (`vehicles` routes, backed by `fac_vehicles`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `facilities` | `facilities` | 4 endpoints |
| `bookings` | `bookings` | 6 endpoints |
| `repair-requests` | `repair-requests` | 4 endpoints |
| `maintenance-schedules` | `maintenance-schedules` | 4 endpoints |
| `inspections` | `inspections` | 4 endpoints |
| `assets` | `assets` | 4 endpoints |
| `contractors` | `contractors` | 4 endpoints |
| `incidents` | `incidents` | 4 endpoints |
| `cleaning-schedules` | `cleaning-schedules` | 4 endpoints |
| `vehicles` | `vehicles` | 4 endpoints |

## Data

10 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `fac_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createFacJobSystem`.
