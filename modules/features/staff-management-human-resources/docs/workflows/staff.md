# Staff workflow — staff management human resources

Route base: `/staff` under `/modules/staff-management-human-resources`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `on_leave` → `left`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `HR_STAFF_INVALID_TRANSITION`.

## Actions

- `staff.create`
- `staff.update`

## Events

`hr.staff.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
