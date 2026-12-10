# Repairs workflow — kit equipment management

Route base: `/repairs` under `/modules/kit-equipment-management`.

## Lifecycle

Status values (DB CHECK constraint):

`open` → `in_progress` → `done`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `KIT_REPAIRS_INVALID_TRANSITION`.

## Actions

- `repairs.create`
- `repairs.update`

## Events

`kit.repairs.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
