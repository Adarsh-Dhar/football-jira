# Departments workflow — department management

Route base: `/departments` under `/modules/department-management`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `archived`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DEPT_DEPARTMENTS_INVALID_TRANSITION`.

## Actions

- `departments.create`
- `departments.update`

## Events

`dept.departments.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
