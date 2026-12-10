# Roles workflow — club structure hierarchy governance

Route base: `/roles` under `/modules/club-structure-hierarchy-governance`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `GOV_ROLES_INVALID_TRANSITION`.

## Actions

- `roles.create`
- `roles.update`

## Events

`gov.roles.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
