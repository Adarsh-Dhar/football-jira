# Migrations — finance budgets club expenditure

12 migrations, applied in order by the central
runner (`modules/db/runner.ts`).

- `001_create_fin_budgets`
- `002_create_fin_budget_lines`
- `003_create_fin_expenditures`
- `004_create_fin_purchase_requests`
- `005_create_fin_suppliers`
- `006_create_fin_invoices`
- `007_create_fin_expense_reports`
- `008_create_fin_fine_fund_ledger`
- `009_create_fin_financial_reports`
- `010_create_fin_audit_logs`
- `011_create_fin_event_outbox`
- `012_extend_fin_event_outbox`

Each migration exports `{{ id, name, up, down }}`; `down`
statements must reverse `up` for rollback support.
