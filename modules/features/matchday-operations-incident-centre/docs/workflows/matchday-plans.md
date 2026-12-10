# MatchdayPlans workflow — matchday operations incident centre

Route base: `/matchday-plans` under `/modules/matchday-operations-incident-centre`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved` → `live` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `MDAY_MATCHDAY_PLANS_INVALID_TRANSITION`.

## Actions

- `matchday-plans.approve`
- `matchday-plans.create`
- `matchday-plans.update`

## Events

`mday.matchday_plans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
