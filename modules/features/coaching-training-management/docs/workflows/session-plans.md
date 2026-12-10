# SessionPlans workflow — coaching training management

Route base: `/session-plans` under `/modules/coaching-training-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COACH_SESSION_PLANS_INVALID_TRANSITION`.

## Actions

- `session-plans.approve`
- `session-plans.create`
- `session-plans.reject`
- `session-plans.update`

## Events

`coach.session_plans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
