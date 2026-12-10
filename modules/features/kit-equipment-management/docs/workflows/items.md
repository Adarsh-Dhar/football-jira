# Items workflow — kit equipment management

Route base: `/items` under `/modules/kit-equipment-management`.

## Lifecycle

Status values (DB CHECK constraint):

`in_stock` → `issued` → `repair` → `retired`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `KIT_ITEMS_INVALID_TRANSITION`.

## Actions

- `items.create`
- `items.update`

## Events

`kit.items.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
