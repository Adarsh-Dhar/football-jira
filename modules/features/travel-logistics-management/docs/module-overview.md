# Module overview

**travel logistics management** (`travel-logistics-management`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/travel-logistics-management`.

## Responsibilities

- Trips domain (`trips` routes, backed by `logi_trips`)
- Itineraries domain (`itineraries` routes, backed by `logi_itineraries`)
- Bookings domain (`bookings` routes, backed by `logi_bookings`)
- TravellerManifest domain (`traveller-manifest` routes, backed by `logi_traveller_manifest`)
- Transfers domain (`transfers` routes, backed by `logi_transfers`)
- EquipmentShipments domain (`equipment-shipments` routes, backed by `logi_equipment_shipments`)
- TravelDocuments domain (`travel-documents` routes, backed by `logi_travel_documents`)
- Disruptions domain (`disruptions` routes, backed by `logi_disruptions`)
- TravelSafetyPlans domain (`travel-safety-plans` routes, backed by `logi_travel_safety_plans`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `trips` | `trips` | 4 endpoints |
| `itineraries` | `itineraries` | 4 endpoints |
| `bookings` | `bookings` | 4 endpoints |
| `traveller-manifest` | `traveller-manifest` | 4 endpoints |
| `transfers` | `transfers` | 4 endpoints |
| `equipment-shipments` | `equipment-shipments` | 4 endpoints |
| `travel-documents` | `travel-documents` | 4 endpoints |
| `disruptions` | `disruptions` | 4 endpoints |
| `travel-safety-plans` | `travel-safety-plans` | 6 endpoints |

## Data

9 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `logi_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createLogiJobSystem`.
