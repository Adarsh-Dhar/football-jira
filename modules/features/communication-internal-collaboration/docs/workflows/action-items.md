# ActionItems workflow — communication internal collaboration

Route base: `/action-items` under `/modules/communication-internal-collaboration`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `done` → `cancelled`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `COMMS_ACTION_ITEMS_INVALID_TRANSITION`.

## Actions

- `action-items.complete`
- `action-items.create`
- `action-items.update`

## Events

`comms.action_items.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
