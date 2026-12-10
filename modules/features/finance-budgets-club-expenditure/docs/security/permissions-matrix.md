# Permissions matrix — finance budgets club expenditure

Permissions declared in `policies/permissions.ts`:

| Permission | String |
|---|---|
| `Read` | `fin.budgets.read` |
| `Manage` | `fin.budgets.manage` |
| `Approve` | `fin.budgets.approve` |
| `Read` | `fin.budget-lines.read` |
| `Manage` | `fin.budget-lines.manage` |
| `Read` | `fin.expenditures.read` |
| `Manage` | `fin.expenditures.manage` |
| `Read` | `fin.purchase-requests.read` |
| `Manage` | `fin.purchase-requests.manage` |
| `Approve` | `fin.purchase-requests.approve` |
| `Read` | `fin.suppliers.read` |
| `Manage` | `fin.suppliers.manage` |
| `Read` | `fin.invoices.read` |
| `Manage` | `fin.invoices.manage` |
| `Approve` | `fin.invoices.approve` |
| `Read` | `fin.expense-reports.read` |
| `Manage` | `fin.expense-reports.manage` |
| `Approve` | `fin.expense-reports.approve` |
| `Read` | `fin.restricted.fine-fund-ledger.read` |
| `Manage` | `fin.restricted.fine-fund-ledger.manage` |
| `Read` | `fin.financial-reports.read` |
| `Manage` | `fin.financial-reports.manage` |

Endpoints declare the permission they require via
`requirePermission(Permission.X)` in `routes/`.
