# Module overview

**travel accommodation relocation** (`travel-accommodation-relocation`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/travel-accommodation-relocation`.

## Responsibilities

- Accommodations domain (`accommodations` routes, backed by `accom_accommodations`)
- Reservations domain (`reservations` routes, backed by `accom_reservations`)
- RoomAllocations domain (`room-allocations` routes, backed by `accom_room_allocations`)
- RelocationCases domain (`relocation-cases` routes, backed by `accom_relocation_cases`)
- RelocationTasks domain (`relocation-tasks` routes, backed by `accom_relocation_tasks`)
- VisaApplications domain (`visa-applications` routes, backed by `accom_visa_applications`)
- FamilyTravel domain (`family-travel` routes, backed by `accom_family_travel`)
- HousingSupport domain (`housing-support` routes, backed by `accom_housing_support`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `accommodations` | `accommodations` | 4 endpoints |
| `reservations` | `reservations` | 6 endpoints |
| `room-allocations` | `room-allocations` | 4 endpoints |
| `relocation-cases` | `relocation-cases` | 4 endpoints |
| `relocation-tasks` | `relocation-tasks` | 4 endpoints |
| `visa-applications` | `visa-applications` | 4 endpoints |
| `family-travel` | `family-travel` | 4 endpoints |
| `housing-support` | `housing-support` | 4 endpoints |

## Data

8 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `accom_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createAccomJobSystem`.
