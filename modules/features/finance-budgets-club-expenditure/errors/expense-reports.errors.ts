import { finError } from "./error-factory.ts";
import { FIN_ERROR_CODES } from "./error-codes.ts";

export function expenseReportsNotFound(expense_reportsId: string) {
  return finError({
    code: FIN_ERROR_CODES.EXPENSE_REPORTS_NOT_FOUND,
    details: { expense_reportsId },
  });
}

export function expenseReportsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return finError({
    code: FIN_ERROR_CODES.EXPENSE_REPORTS_INVALID_TRANSITION,
    details,
  });
}
