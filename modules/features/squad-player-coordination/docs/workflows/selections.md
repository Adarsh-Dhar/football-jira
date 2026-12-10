# Selections workflow — squad player coordination

Route base: `/selections` under `/modules/squad-player-coordination`.

## Lifecycle

Status values (DB CHECK constraint):

`proposed` → `confirmed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SQUAD_SELECTIONS_INVALID_TRANSITION`.

## Actions

- `selections.approve`
- `selections.create`
- `selections.reject`
- `selections.update`

## Events

`squad.selections.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
