# Grievances workflow — staff management human resources

Route base: `/grievances` under `/modules/staff-management-human-resources`.

## Lifecycle

Status values (DB CHECK constraint):

`received` → `under_review` → `resolved` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `HR_GRIEVANCES_INVALID_TRANSITION`.

## Actions

- `grievances.create`
- `grievances.update`

## Events

`hr.grievances.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
