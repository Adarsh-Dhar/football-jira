# ChangeEvents workflow — change impact engine

Route base: `/change-events` under `/modules/change-impact-engine`.

## Lifecycle

Status values (DB CHECK constraint):

`detected` → `analysed` → `actioned` → `closed`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `IMPACT_CHANGE_EVENTS_INVALID_TRANSITION`.

## Actions

- `change-events.create`
- `change-events.update`

## Events

`impact.change_events.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
