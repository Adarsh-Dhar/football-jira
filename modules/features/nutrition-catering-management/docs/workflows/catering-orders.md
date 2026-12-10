# CateringOrders workflow — nutrition catering management

Route base: `/catering-orders` under `/modules/nutrition-catering-management`.

## Lifecycle

Status values (DB CHECK constraint):

`requested` → `confirmed` → `delivered`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `NUTR_CATERING_ORDERS_INVALID_TRANSITION`.

## Actions

- `catering-orders.create`
- `catering-orders.update`

## Events

`nutr.catering_orders.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
