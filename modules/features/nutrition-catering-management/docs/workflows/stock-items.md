# StockItems workflow — nutrition catering management

Route base: `/stock-items` under `/modules/nutrition-catering-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `stock-items.create`
- `stock-items.update`

## Events

`nutr.stock_items.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
