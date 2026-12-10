# CounsellingAppointments workflow — player welfare personal support

Route base: `/counselling-appointments` under `/modules/player-welfare-personal-support`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `attended` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `WELF_COUNSELLING_APPOINTMENTS_INVALID_TRANSITION`.

## Actions

- `counselling-appointments.create`
- `counselling-appointments.update`

## Events

`welf.counselling_appointments.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
