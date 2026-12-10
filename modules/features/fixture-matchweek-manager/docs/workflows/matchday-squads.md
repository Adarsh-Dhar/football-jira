# MatchdaySquads workflow — fixture matchweek manager

Route base: `/matchday-squads` under `/modules/fixture-matchweek-manager`.

## Lifecycle

Status values (DB CHECK constraint):

`selected` → `bench` → `excluded`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIXT_MATCHDAY_SQUADS_INVALID_TRANSITION`.

## Actions

- `matchday-squads.approve`
- `matchday-squads.create`
- `matchday-squads.reject`
- `matchday-squads.update`

## Events

`fixt.matchday_squads.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
