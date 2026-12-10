# BudgetLines workflow — finance budgets club expenditure

Route base: `/budget-lines` under `/modules/finance-budgets-club-expenditure`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `budget-lines.create`
- `budget-lines.update`

## Events

`fin.budget_lines.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
