# BudgetPlans workflow — season planning long term strategy

Route base: `/budget-plans` under `/modules/season-planning-long-term-strategy`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEASON_BUDGET_PLANS_INVALID_TRANSITION`.

## Actions

- `budget-plans.approve`
- `budget-plans.create`
- `budget-plans.update`

## Events

`season.budget_plans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
