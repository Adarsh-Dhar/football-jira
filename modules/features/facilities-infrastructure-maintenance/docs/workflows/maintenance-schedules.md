# MaintenanceSchedules workflow — facilities infrastructure maintenance

Route base: `/maintenance-schedules` under `/modules/facilities-infrastructure-maintenance`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `done` → `overdue`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FAC_MAINTENANCE_SCHEDULES_INVALID_TRANSITION`.

## Actions

- `maintenance-schedules.create`
- `maintenance-schedules.update`

## Events

`fac.maintenance_schedules.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
