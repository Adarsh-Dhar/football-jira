import { finError } from "./error-factory.ts";
import { FIN_ERROR_CODES } from "./error-codes.ts";

export function financialReportsNotFound(financial_reportsId: string) {
  return finError({
    code: FIN_ERROR_CODES.FINANCIAL_REPORTS_NOT_FOUND,
    details: { financial_reportsId },
  });
}

export function financialReportsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return finError({
    code: FIN_ERROR_CODES.FINANCIAL_REPORTS_INVALID_TRANSITION,
    details,
  });
}
