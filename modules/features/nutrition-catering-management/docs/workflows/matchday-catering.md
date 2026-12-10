# MatchdayCatering workflow — nutrition catering management

Route base: `/matchday-catering` under `/modules/nutrition-catering-management`.

## Lifecycle

Status values (DB CHECK constraint):

`planned` → `confirmed` → `served`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `NUTR_MATCHDAY_CATERING_INVALID_TRANSITION`.

## Actions

- `matchday-catering.create`
- `matchday-catering.update`

## Events

`nutr.matchday_catering.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
