# CleaningSchedules workflow — facilities infrastructure maintenance

Route base: `/cleaning-schedules` under `/modules/facilities-infrastructure-maintenance`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `done`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FAC_CLEANING_SCHEDULES_INVALID_TRANSITION`.

## Actions

- `cleaning-schedules.create`
- `cleaning-schedules.update`

## Events

`fac.cleaning_schedules.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
