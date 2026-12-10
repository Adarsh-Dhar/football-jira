# StockLevels workflow — kit equipment management

Route base: `/stock-levels` under `/modules/kit-equipment-management`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `stock-levels.create`
- `stock-levels.update`

## Events

`kit.stock_levels.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
