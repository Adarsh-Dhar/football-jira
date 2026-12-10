# FineFundLedger workflow — finance budgets club expenditure

Route base: `/fine-fund-ledger` under `/modules/finance-budgets-club-expenditure`.

## Lifecycle

No status state machine — the record is created, updated and read through the standard CRUD endpoints.

## Actions

- `fine-fund-ledger.create`
- `fine-fund-ledger.update`

## Events

`fin.fine_fund_ledger.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
