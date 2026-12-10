# SecurityPlans workflow — security safety risk management

Route base: `/security-plans` under `/modules/security-safety-risk-management`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `approved`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `SEC_SECURITY_PLANS_INVALID_TRANSITION`.

## Actions

- `security-plans.approve`
- `security-plans.create`
- `security-plans.update`

## Events

`sec.security_plans.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
