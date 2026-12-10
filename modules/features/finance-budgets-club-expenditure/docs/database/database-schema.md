# Database schema — finance budgets club expenditure

9 domain tables, plus `fin_audit_logs` and `fin_event_outbox`.

Domain tables:

- `fin_budgets`
- `fin_budget_lines`
- `fin_expenditures`
- `fin_purchase_requests`
- `fin_suppliers`
- `fin_invoices`
- `fin_expense_reports`
- `fin_fine_fund_ledger`
- `fin_financial_reports`

Every table carries `club_id` for tenant isolation, `created_at`
and `updated_at` timestamps, and a `status` column with a CHECK
constraint mirroring the state machine in
`utils/status.utils.ts` where applicable.

Migrations live in `database/migrations/` and are applied by the
central runner in `modules/db/` in filename order.
