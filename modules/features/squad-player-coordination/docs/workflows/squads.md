# Squads workflow — squad player coordination

Route base: `/squads` under `/modules/squad-player-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `archived`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SQUAD_SQUADS_INVALID_TRANSITION`.

## Actions

- `squads.create`
- `squads.update`

## Events

`squad.squads.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
