# Members workflow — department management

Route base: `/members` under `/modules/department-management`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `ended`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DEPT_MEMBERS_INVALID_TRANSITION`.

## Actions

- `members.create`
- `members.update`

## Events

`dept.members.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
