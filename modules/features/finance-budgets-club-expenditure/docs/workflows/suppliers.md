# Suppliers workflow — finance budgets club expenditure

Route base: `/suppliers` under `/modules/finance-budgets-club-expenditure`.

## Lifecycle

Status values (DB CHECK constraint):

`active` → `inactive`

Transitions are validated by the state machine in `utils/status.utils.ts`; illegal jumps return `FIN_SUPPLIERS_INVALID_TRANSITION`.

## Actions

- `suppliers.create`
- `suppliers.update`

## Events

`fin.suppliers.created` / `.updated` (and one event
per status value where applicable) are emitted through the
transactional outbox — see `docs/events/`.
