# RoleAssignments workflow — club structure hierarchy governance

Route base: `/role-assignments` under `/modules/club-structure-hierarchy-governance`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `ended`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `GOV_ROLE_ASSIGNMENTS_INVALID_TRANSITION`.

## Actions

- `role-assignments.create`
- `role-assignments.update`

## Events

`gov.role_assignments.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
