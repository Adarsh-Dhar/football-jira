# Matchweeks workflow — fixture matchweek manager

Route base: `/matchweeks` under `/modules/fixture-matchweek-manager`.

## Lifecycle

Status values (DB CHECK constraint):

`planning` → `active` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIXT_MATCHWEEKS_INVALID_TRANSITION`.

## Actions

- `matchweeks.create`
- `matchweeks.update`

## Events

`fixt.matchweeks.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
