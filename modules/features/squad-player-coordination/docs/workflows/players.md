# Players workflow — squad player coordination

Route base: `/players` under `/modules/squad-player-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `on_loan` → `inactive` → `departed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SQUAD_PLAYERS_INVALID_TRANSITION`.

## Actions

- `players.create`
- `players.update`

## Events

`squad.players.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
