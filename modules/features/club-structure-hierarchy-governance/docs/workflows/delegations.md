# Delegations workflow — club structure hierarchy governance

Route base: `/delegations` under `/modules/club-structure-hierarchy-governance`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `expired` → `revoked`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `GOV_DELEGATIONS_INVALID_TRANSITION`.

## Actions

- `delegations.approve`
- `delegations.create`
- `delegations.reject`
- `delegations.update`

## Events

`gov.delegations.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
