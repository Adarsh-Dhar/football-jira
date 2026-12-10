# Expenditures workflow — finance budgets club expenditure

Route base: `/expenditures` under `/modules/finance-budgets-club-expenditure`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `expenditures.create`
- `expenditures.update`

## Events

`fin.expenditures.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
