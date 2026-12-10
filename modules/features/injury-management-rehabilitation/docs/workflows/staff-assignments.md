# StaffAssignments workflow — injury management rehabilitation

Route base: `/staff-assignments` under `/modules/injury-management-rehabilitation`.

## Lifecycle

Status values (DB CHECK constraint):

`assigned` → `ended`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `INJURY_STAFF_ASSIGNMENTS_INVALID_TRANSITION`.

## Actions

- `staff-assignments.create`
- `staff-assignments.update`

## Events

`injury.staff_assignments.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
