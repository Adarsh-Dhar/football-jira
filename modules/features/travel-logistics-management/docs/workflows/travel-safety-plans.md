# TravelSafetyPlans workflow — travel logistics management

Route base: `/travel-safety-plans` under `/modules/travel-logistics-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `LOGI_TRAVEL_SAFETY_PLANS_INVALID_TRANSITION`.

## Actions

- `travel-safety-plans.approve`
- `travel-safety-plans.create`
- `travel-safety-plans.reject`
- `travel-safety-plans.update`

## Events

`logi.travel_safety_plans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
