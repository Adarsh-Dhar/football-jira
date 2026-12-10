# LeaveRequests workflow — staff management human resources

Route base: `/leave-requests` under `/modules/staff-management-human-resources`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `approved` → `rejected` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `HR_LEAVE_REQUESTS_INVALID_TRANSITION`.

## Actions

- `leave-requests.approve`
- `leave-requests.create`
- `leave-requests.reject`
- `leave-requests.update`

## Events

`hr.leave_requests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
