# DepartmentTransfers workflow — staff management human resources

Route base: `/department-transfers` under `/modules/staff-management-human-resources`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `approved` → `rejected` → `completed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `HR_DEPARTMENT_TRANSFERS_INVALID_TRANSITION`.

## Actions

- `department-transfers.approve`
- `department-transfers.create`
- `department-transfers.reject`
- `department-transfers.update`

## Events

`hr.department_transfers.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
