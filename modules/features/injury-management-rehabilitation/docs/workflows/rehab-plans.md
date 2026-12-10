# RehabPlans workflow — injury management rehabilitation

Route base: `/rehab-plans` under `/modules/injury-management-rehabilitation`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `INJURY_REHAB_PLANS_INVALID_TRANSITION`.

## Actions

- `rehab-plans.create`
- `rehab-plans.update`

## Events

`injury.rehab_plans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
