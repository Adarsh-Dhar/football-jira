# finance-budgets-club-expenditure

Status: scaffold (all endpoints return 501).
Guide source: Section 14 - Finance, Budgets & Club Expenditure.
Permission prefix: `fin.` (restricted resources use `fin.restricted.`).

| Guide item | Route | Table | Access |
|---|---|---|---|
| Department budgets; Budget planning | `/budgets` | `fin_budgets` |  + approval |
| Travel, dinner, kit and catering budgets | `/budget-lines` | `fin_budget_lines` |  |
| Matchweek and event expenditure | `/expenditures` | `fin_expenditures` |  |
| Purchase requests and approvals | `/purchase-requests` | `fin_purchase_requests` |  + approval |
| Supplier management | `/suppliers` | `fin_suppliers` |  |
| Invoice coordination | `/invoices` | `fin_invoices` |  + approval |
| Expense reports | `/expense-reports` | `fin_expense_reports` |  + approval |
| Fine fund accounting | `/fine-fund-ledger` | `fin_fine_fund_ledger` | restricted |
| Budget utilisation; Financial reporting | `/financial-reports` | `fin_financial_reports` |  |

Also generated: `fin_audit_logs`, `fin_event_outbox`.

## Notes

Accounting and payroll remain in the finance system. This module coordinates budgets, approvals and reporting only. No endpoint deducts wages.

Not built: services, repositories, jobs, events, integrations, tests.
