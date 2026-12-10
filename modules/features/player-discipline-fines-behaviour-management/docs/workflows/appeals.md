# Appeals workflow — player discipline fines behaviour management

Route base: `/appeals` under `/modules/player-discipline-fines-behaviour-management`.

## Lifecycle

Status values (DB CHECK constraint):

`submitted` → `under_review` → `upheld` → `overturned`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DISC_APPEALS_INVALID_TRANSITION`.

## Actions

- `appeals.approve`
- `appeals.create`
- `appeals.reject`
- `appeals.update`

## Events

`disc.appeals.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
