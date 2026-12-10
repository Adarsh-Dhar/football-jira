# Event catalogue — finance budgets club expenditure

Domain events emitted by this module (37 types).

| Event key | Name |
|---|---|
| `budgetLines.created` | `fin.budget_lines.created` |
| `budgetLines.updated` | `fin.budget_lines.updated` |
| `budgets.created` | `fin.budgets.created` |
| `budgets.updated` | `fin.budgets.updated` |
| `budgets.draft` | `fin.budgets.draft` |
| `budgets.approved` | `fin.budgets.approved` |
| `budgets.closed` | `fin.budgets.closed` |
| `expenditures.created` | `fin.expenditures.created` |
| `expenditures.updated` | `fin.expenditures.updated` |
| `expenseReports.created` | `fin.expense_reports.created` |
| `expenseReports.updated` | `fin.expense_reports.updated` |
| `expenseReports.draft` | `fin.expense_reports.draft` |
| `expenseReports.submitted` | `fin.expense_reports.submitted` |
| `expenseReports.approved` | `fin.expense_reports.approved` |
| `expenseReports.reimbursed` | `fin.expense_reports.reimbursed` |
| `financialReports.created` | `fin.financial_reports.created` |
| `financialReports.updated` | `fin.financial_reports.updated` |
| `financialReports.requested` | `fin.financial_reports.requested` |
| `financialReports.generated` | `fin.financial_reports.generated` |
| `fineFundLedger.created` | `fin.fine_fund_ledger.created` |
| `fineFundLedger.updated` | `fin.fine_fund_ledger.updated` |
| `invoices.created` | `fin.invoices.created` |
| `invoices.updated` | `fin.invoices.updated` |
| `invoices.received` | `fin.invoices.received` |
| `invoices.approved` | `fin.invoices.approved` |
| `invoices.paid` | `fin.invoices.paid` |
| `invoices.disputed` | `fin.invoices.disputed` |
| `purchaseRequests.created` | `fin.purchase_requests.created` |
| `purchaseRequests.updated` | `fin.purchase_requests.updated` |
| `purchaseRequests.submitted` | `fin.purchase_requests.submitted` |
| `purchaseRequests.approved` | `fin.purchase_requests.approved` |
| `purchaseRequests.rejected` | `fin.purchase_requests.rejected` |
| `purchaseRequests.ordered` | `fin.purchase_requests.ordered` |
| `suppliers.created` | `fin.suppliers.created` |
| `suppliers.updated` | `fin.suppliers.updated` |
| `suppliers.active` | `fin.suppliers.active` |
| `suppliers.inactive` | `fin.suppliers.inactive` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
