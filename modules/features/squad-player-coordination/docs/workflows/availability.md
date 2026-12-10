# Availability workflow — squad player coordination

Route base: `/availability` under `/modules/squad-player-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`current` → `superseded`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SQUAD_AVAILABILITY_INVALID_TRANSITION`.

## Actions

- `availability.create`
- `availability.update`

## Events

`squad.availability.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
