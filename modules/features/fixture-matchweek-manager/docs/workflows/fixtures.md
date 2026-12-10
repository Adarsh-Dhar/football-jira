# Fixtures workflow — fixture matchweek manager

Route base: `/fixtures` under `/modules/fixture-matchweek-manager`.

## Lifecycle

Status values (DB CHECK constraint):

`scheduled` → `postponed` → `played` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIXT_FIXTURES_INVALID_TRANSITION`.

## Actions

- `fixtures.create`
- `fixtures.update`

## Events

`fixt.fixtures.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
