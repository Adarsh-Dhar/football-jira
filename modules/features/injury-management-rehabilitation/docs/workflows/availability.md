# Availability workflow — injury management rehabilitation

Route base: `/availability` under `/modules/injury-management-rehabilitation`.

## Lifecycle

Status values (DB CHECK constraint):

`current` → `superseded`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `INJURY_AVAILABILITY_INVALID_TRANSITION`.

## Actions

- `availability.create`
- `availability.update`

## Events

`injury.availability.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
