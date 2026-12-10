# Module overview

**finance budgets club expenditure** (`finance-budgets-club-expenditure`) is a self-contained backend module of the
Matchday OS platform, mounted at `/modules/finance-budgets-club-expenditure`.

## Responsibilities

- Budgets domain (`budgets` routes, backed by `fin_budgets`)
- BudgetLines domain (`budget-lines` routes, backed by `fin_budget_lines`)
- Expenditures domain (`expenditures` routes, backed by `fin_expenditures`)
- PurchaseRequests domain (`purchase-requests` routes, backed by `fin_purchase_requests`)
- Suppliers domain (`suppliers` routes, backed by `fin_suppliers`)
- Invoices domain (`invoices` routes, backed by `fin_invoices`)
- ExpenseReports domain (`expense-reports` routes, backed by `fin_expense_reports`)
- FineFundLedger domain (`fine-fund-ledger` routes, backed by `fin_fine_fund_ledger`)
- FinancialReports domain (`financial-reports` routes, backed by `fin_financial_reports`)

## Domains

| Domain | Route base | Endpoints |
|---|---|---|
| `budgets` | `budgets` | 6 endpoints |
| `budget-lines` | `budget-lines` | 4 endpoints |
| `expenditures` | `expenditures` | 4 endpoints |
| `purchase-requests` | `purchase-requests` | 6 endpoints |
| `suppliers` | `suppliers` | 4 endpoints |
| `invoices` | `invoices` | 6 endpoints |
| `expense-reports` | `expense-reports` | 6 endpoints |
| `fine-fund-ledger` | `fine-fund-ledger` | 4 endpoints |
| `financial-reports` | `financial-reports` | 4 endpoints |

## Data

9 domain tables, plus audit log and event outbox tables, managed by
numbered migrations under `database/migrations/` and applied by the
central migration runner (`modules/db/`).

## Cross-cutting

- Authentication, club context, permission checks, body validation,
  idempotency and audit middleware are applied per route.
- Domain events are written to `fin_event_outbox` in the same
  transaction as the mutation and drained by the module's
  `integrations.outbox-dispatch` scheduled job.
- Scheduled jobs live under `jobs/` and are started by the central
  server via `createFinJobSystem`.
