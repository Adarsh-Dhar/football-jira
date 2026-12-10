# MatchdayKitPlans workflow — kit equipment management

Route base: `/matchday-kit-plans` under `/modules/kit-equipment-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `confirmed` → `packed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `KIT_MATCHDAY_KIT_PLANS_INVALID_TRANSITION`.

## Actions

- `matchday-kit-plans.create`
- `matchday-kit-plans.update`

## Events

`kit.matchday_kit_plans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
