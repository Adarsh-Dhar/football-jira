# Appointments workflow — medical performance coordination

Route base: `/appointments` under `/modules/medical-performance-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `completed` → `cancelled` → `no_show`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MEDP_APPOINTMENTS_INVALID_TRANSITION`.

## Actions

- `appointments.create`
- `appointments.update`

## Events

`medp.appointments.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
