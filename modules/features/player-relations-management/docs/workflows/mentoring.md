# Mentoring workflow — player relations management

Route base: `/mentoring` under `/modules/player-relations-management`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `ended`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `REL_MENTORING_INVALID_TRANSITION`.

## Actions

- `mentoring.create`
- `mentoring.update`

## Events

`rel.mentoring.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
