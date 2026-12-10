# TreatmentRooms workflow — medical performance coordination

Route base: `/treatment-rooms` under `/modules/medical-performance-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`booked` → `released`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MEDP_TREATMENT_ROOMS_INVALID_TRANSITION`.

## Actions

- `treatment-rooms.create`
- `treatment-rooms.update`

## Events

`medp.treatment_rooms.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
