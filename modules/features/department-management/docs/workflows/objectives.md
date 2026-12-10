# Objectives workflow — department management

Route base: `/objectives` under `/modules/department-management`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `in_progress` → `achieved` → `dropped`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DEPT_OBJECTIVES_INVALID_TRANSITION`.

## Actions

- `objectives.create`
- `objectives.update`

## Events

`dept.objectives.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
