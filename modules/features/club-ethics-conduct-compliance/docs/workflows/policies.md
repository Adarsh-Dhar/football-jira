# Policies workflow — club ethics conduct compliance

Route base: `/policies` under `/modules/club-ethics-conduct-compliance`.

## Lifecycle

Status values (DB CHECK constraint):

`draft` → `active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `ETHICS_POLICIES_INVALID_TRANSITION`.

## Actions

- `policies.approve`
- `policies.create`
- `policies.reject`
- `policies.update`

## Events

`ethics.policies.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
