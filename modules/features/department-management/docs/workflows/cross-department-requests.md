# CrossDepartmentRequests workflow — department management

Route base: `/cross-department-requests` under `/modules/department-management`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `accepted` → `completed` → `declined`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DEPT_CROSS_DEPARTMENT_REQUESTS_INVALID_TRANSITION`.

## Actions

- `cross-department-requests.create`
- `cross-department-requests.update`

## Events

`dept.cross_department_requests.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
