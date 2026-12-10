# Sanctions workflow — player discipline fines behaviour management

Route base: `/sanctions` under `/modules/player-discipline-fines-behaviour-management`.

## Lifecycle

Status values (DB CHECK constraint):

`proposed` → `approved` → `notified` → `paid` → `disputed` → `waived`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `DISC_SANCTIONS_INVALID_TRANSITION`.

## Actions

- `sanctions.approve`
- `sanctions.create`
- `sanctions.reject`
- `sanctions.update`

## Events

`disc.sanctions.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
