# LeadershipGroup workflow — player relations management

Route base: `/leadership-group` under `/modules/player-relations-management`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `ended`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `REL_LEADERSHIP_GROUP_INVALID_TRANSITION`.

## Actions

- `leadership-group.create`
- `leadership-group.update`

## Events

`rel.leadership_group.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
