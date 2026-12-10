# Orders workflow — kit equipment management

Route base: `/orders` under `/modules/kit-equipment-management`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `ordered` → `delivered`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `KIT_ORDERS_INVALID_TRANSITION`.

## Actions

- `orders.approve`
- `orders.create`
- `orders.reject`
- `orders.update`

## Events

`kit.orders.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
