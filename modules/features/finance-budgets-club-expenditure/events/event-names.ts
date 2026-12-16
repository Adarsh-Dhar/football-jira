export const FIN_EVENT_NAMES = {
  budgetLines: {
    created: "fin.budget_lines.created",
    updated: "fin.budget_lines.updated",
  },
  budgets: {
    created: "fin.budgets.created",
    updated: "fin.budgets.updated",
    draft: "fin.budgets.draft",
    approved: "fin.budgets.approved",
    closed: "fin.budgets.closed",
  },
  expenditures: {
    created: "fin.expenditures.created",
    updated: "fin.expenditures.updated",
  },
  expenseReports: {
    created: "fin.expense_reports.created",
    updated: "fin.expense_reports.updated",
    draft: "fin.expense_reports.draft",
    submitted: "fin.expense_reports.submitted",
    approved: "fin.expense_reports.approved",
    reimbursed: "fin.expense_reports.reimbursed",
  },
  financialReports: {
    created: "fin.financial_reports.created",
    updated: "fin.financial_reports.updated",
    requested: "fin.financial_reports.requested",
    generated: "fin.financial_reports.generated",
  },
  fineFundLedger: {
    created: "fin.fine_fund_ledger.created",
    updated: "fin.fine_fund_ledger.updated",
  },
  invoices: {
    created: "fin.invoices.created",
    updated: "fin.invoices.updated",
    received: "fin.invoices.received",
    approved: "fin.invoices.approved",
    partially_paid: "fin.invoices.partially_paid",
    paid: "fin.invoices.paid",
    disputed: "fin.invoices.disputed",
  },
  payments: {
    recorded: "fin.payments.recorded",
  },
  reimbursements: {
    recorded: "fin.expense_reimbursements.recorded",
  },
  purchaseRequests: {
    created: "fin.purchase_requests.created",
    updated: "fin.purchase_requests.updated",
    submitted: "fin.purchase_requests.submitted",
    approved: "fin.purchase_requests.approved",
    rejected: "fin.purchase_requests.rejected",
    ordered: "fin.purchase_requests.ordered",
  },
  suppliers: {
    created: "fin.suppliers.created",
    updated: "fin.suppliers.updated",
    active: "fin.suppliers.active",
    inactive: "fin.suppliers.inactive",
  },
} as const;

type DeepValueOf<T> =
  T extends string
    ? T
    : T extends object
      ? { [K in keyof T]: DeepValueOf<T[K]> }[keyof T]
      : never;

export type FinEventName =
  DeepValueOf<typeof FIN_EVENT_NAMES>;
