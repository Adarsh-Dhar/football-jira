# MealPlans workflow — nutrition catering management

Route base: `/meal-plans` under `/modules/nutrition-catering-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `confirmed` → `served`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `NUTR_MEAL_PLANS_INVALID_TRANSITION`.

## Actions

- `meal-plans.create`
- `meal-plans.update`

## Events

`nutr.meal_plans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
