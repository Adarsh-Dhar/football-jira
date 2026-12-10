# Approvals workflow — recruitment scouting talent identification

Route base: `/approvals` under `/modules/recruitment-scouting-talent-identification`.

## Lifecycle

Status values (DB CHECK constraint):

`pending` → `approved` → `rejected`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `RECRUIT_APPROVALS_INVALID_TRANSITION`.

## Actions

- `approvals.approve`
- `approvals.create`
- `approvals.reject`
- `approvals.update`

## Events

`recruit.approvals.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
