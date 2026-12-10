# Competitions workflow — fixture matchweek manager

Route base: `/competitions` under `/modules/fixture-matchweek-manager`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIXT_COMPETITIONS_INVALID_TRANSITION`.

## Actions

- `competitions.create`
- `competitions.update`

## Events

`fixt.competitions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
