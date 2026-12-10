# DinnerPlans workflow — team culture social activities team bonding

Route base: `/dinner-plans` under `/modules/team-culture-social-activities-team-bonding`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `booked` → `done`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `CULTURE_DINNER_PLANS_INVALID_TRANSITION`.

## Actions

- `dinner-plans.create`
- `dinner-plans.update`

## Events

`culture.dinner_plans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
