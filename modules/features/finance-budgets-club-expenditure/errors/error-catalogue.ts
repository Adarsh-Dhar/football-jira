import { FIN_ERROR_CODES as CODES } from "./error-codes.ts";
import type { FinErrorCode } from "./error-codes.ts";

export interface ErrorCatalogueEntry {
  status: number;
  message: string;
}

/**
 * Default HTTP status and message for every stable error
 * code. Domain factories may override the message but should
 * keep the status unless there is a documented reason.
 */
export const ERROR_CATALOGUE: Record<
  FinErrorCode,
  ErrorCatalogueEntry
> = {
  [CODES.VALIDATION_ERROR]: {
    status: 400,
    message: "Request validation failed",
  },

  [CODES.AUTHENTICATION_REQUIRED]: {
    status: 401,
    message: "Authentication is required",
  },
  [CODES.INVALID_TOKEN]: {
    status: 401,
    message: "Invalid or expired token",
  },
  [CODES.ACCESS_DENIED]: {
    status: 403,
    message: "Access denied",
  },

  [CODES.BUDGET_LINES_NOT_FOUND]: {
    status: 404,
    message: "BudgetLines not found",
  },

  [CODES.BUDGETS_NOT_FOUND]: {
    status: 404,
    message: "Budgets not found",
  },
  [CODES.BUDGETS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid budgets status transition",
  },

  [CODES.EXPENDITURES_NOT_FOUND]: {
    status: 404,
    message: "Expenditures not found",
  },

  [CODES.EXPENSE_REPORTS_NOT_FOUND]: {
    status: 404,
    message: "ExpenseReports not found",
  },
  [CODES.EXPENSE_REPORTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid expense-reports status transition",
  },

  [CODES.FINANCIAL_REPORTS_NOT_FOUND]: {
    status: 404,
    message: "FinancialReports not found",
  },
  [CODES.FINANCIAL_REPORTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid financial-reports status transition",
  },

  [CODES.FINE_FUND_LEDGER_NOT_FOUND]: {
    status: 404,
    message: "FineFundLedger not found",
  },

  [CODES.INVOICES_NOT_FOUND]: {
    status: 404,
    message: "Invoices not found",
  },
  [CODES.INVOICES_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid invoices status transition",
  },

  [CODES.PURCHASE_REQUESTS_NOT_FOUND]: {
    status: 404,
    message: "PurchaseRequests not found",
  },
  [CODES.PURCHASE_REQUESTS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid purchase-requests status transition",
  },

  [CODES.SUPPLIERS_NOT_FOUND]: {
    status: 404,
    message: "Suppliers not found",
  },
  [CODES.SUPPLIERS_INVALID_TRANSITION]: {
    status: 422,
    message: "Invalid suppliers status transition",
  },

  [CODES.DATABASE_ERROR]: {
    status: 500,
    message: "Database operation failed",
  },
  [CODES.DATABASE_CONSTRAINT_VIOLATION]: {
    status: 409,
    message: "Database constraint violation",
  },
  [CODES.TRANSACTION_FAILED]: {
    status: 500,
    message: "Transaction failed",
  },

  [CODES.JOB_NOT_REGISTERED]: {
    status: 500,
    message: "Job is not registered",
  },
  [CODES.JOB_INVALID_PAYLOAD]: {
    status: 400,
    message: "Invalid job payload",
  },
  [CODES.JOB_EXECUTION_FAILED]: {
    status: 500,
    message: "Job execution failed",
  },
  [CODES.JOB_RETRY_LIMIT_EXCEEDED]: {
    status: 500,
    message: "Job retry limit exceeded",
  },

  [CODES.INTERNAL_SERVER_ERROR]: {
    status: 500,
    message: "Internal server error",
  },
};

export function catalogueEntry(
  code: FinErrorCode,
): ErrorCatalogueEntry {
  return ERROR_CATALOGUE[code];
}
