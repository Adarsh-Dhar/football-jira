# ActionPlans workflow — change impact engine

Route base: `/action-plans` under `/modules/change-impact-engine`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `in_progress` → `done` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `IMPACT_ACTION_PLANS_INVALID_TRANSITION`.

## Actions

- `action-plans.create`
- `action-plans.update`

## Events

`impact.action_plans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
