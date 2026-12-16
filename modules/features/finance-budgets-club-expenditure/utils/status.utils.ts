/**
 * finance-budgets-club-expenditure domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// Budgets
export const BUDGETS_STATUSES = [
  "draft",
  "approved",
  "closed",
] as const;
export type BudgetsStatus = (typeof BUDGETS_STATUSES)[number];

export const BUDGETS_STATUS_TRANSITIONS: Record<
  BudgetsStatus,
  readonly string[]
> = {
  "draft": ["draft", "approved", "closed"],
  "approved": ["draft", "closed"],
  "closed": [],
};

// ExpenseReports
export const EXPENSE_REPORTS_STATUSES = [
  "draft",
  "submitted",
  "approved",
  "reimbursed",
] as const;
export type ExpenseReportsStatus = (typeof EXPENSE_REPORTS_STATUSES)[number];

export const EXPENSE_REPORTS_STATUS_TRANSITIONS: Record<
  ExpenseReportsStatus,
  readonly string[]
> = {
  "draft": ["submitted", "approved", "reimbursed"],
  "submitted": ["draft", "approved", "reimbursed"],
  "approved": ["draft", "submitted", "reimbursed"],
  "reimbursed": ["draft", "submitted", "approved"],
};

// FinancialReports
export const FINANCIAL_REPORTS_STATUSES = [
  "requested",
  "generated",
] as const;
export type FinancialReportsStatus = (typeof FINANCIAL_REPORTS_STATUSES)[number];

export const FINANCIAL_REPORTS_STATUS_TRANSITIONS: Record<
  FinancialReportsStatus,
  readonly string[]
> = {
  "requested": ["generated"],
  "generated": ["requested"],
};

// Invoices
export const INVOICES_STATUSES = [
  "received",
  "approved",
  "partially_paid",
  "paid",
  "disputed",
] as const;
export type InvoicesStatus = (typeof INVOICES_STATUSES)[number];

export const INVOICES_STATUS_TRANSITIONS: Record<
  InvoicesStatus,
  readonly string[]
> = {
  "received": ["approved", "paid", "partially_paid", "disputed"],
  "approved": ["received", "paid", "partially_paid", "disputed"],
  "partially_paid": ["received", "approved", "paid", "disputed"],
  "paid": ["received", "approved", "partially_paid", "disputed"],
  "disputed": ["received", "approved", "paid", "partially_paid"],
};

// PurchaseRequests
export const PURCHASE_REQUESTS_STATUSES = [
  "submitted",
  "approved",
  "rejected",
  "ordered",
] as const;
export type PurchaseRequestsStatus = (typeof PURCHASE_REQUESTS_STATUSES)[number];

export const PURCHASE_REQUESTS_STATUS_TRANSITIONS: Record<
  PurchaseRequestsStatus,
  readonly string[]
> = {
  "submitted": ["approved", "rejected", "ordered"],
  "approved": ["submitted", "rejected", "ordered"],
  "rejected": [],
  "ordered": ["submitted", "approved", "rejected"],
};

// Suppliers
export const SUPPLIERS_STATUSES = [
  "active",
  "inactive",
] as const;
export type SuppliersStatus = (typeof SUPPLIERS_STATUSES)[number];

export const SUPPLIERS_STATUS_TRANSITIONS: Record<
  SuppliersStatus,
  readonly string[]
> = {
  "active": ["inactive"],
  "inactive": ["active"],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
