# ScreeningSchedules workflow — medical performance coordination

Route base: `/screening-schedules` under `/modules/medical-performance-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `completed` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MEDP_SCREENING_SCHEDULES_INVALID_TRANSITION`.

## Actions

- `screening-schedules.create`
- `screening-schedules.update`

## Events

`medp.screening_schedules.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
