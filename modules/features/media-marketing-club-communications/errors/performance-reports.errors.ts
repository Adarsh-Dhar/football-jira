import { mktgError } from "./error-factory.ts";
import { MKTG_ERROR_CODES } from "./error-codes.ts";

export function performanceReportsNotFound(performance_reportsId: string) {
  return mktgError({
    code: MKTG_ERROR_CODES.PERFORMANCE_REPORTS_NOT_FOUND,
    details: { performance_reportsId },
  });
}

export function performanceReportsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mktgError({
    code: MKTG_ERROR_CODES.PERFORMANCE_REPORTS_INVALID_TRANSITION,
    details,
  });
}
