# Policies workflow — club structure hierarchy governance

Route base: `/policies` under `/modules/club-structure-hierarchy-governance`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `GOV_POLICIES_INVALID_TRANSITION`.

## Actions

- `policies.approve`
- `policies.create`
- `policies.reject`
- `policies.update`

## Events

`gov.policies.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
