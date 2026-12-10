# SupplementApprovals workflow — nutrition catering management

Route base: `/supplement-approvals` under `/modules/nutrition-catering-management`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `approved` → `rejected`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `NUTR_SUPPLEMENT_APPROVALS_INVALID_TRANSITION`.

## Actions

- `supplement-approvals.approve`
- `supplement-approvals.create`
- `supplement-approvals.reject`
- `supplement-approvals.update`

## Events

`nutr.supplement_approvals.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
