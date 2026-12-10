import { compError } from "./error-factory.ts";
import { COMP_ERROR_CODES } from "./error-codes.ts";

export function adminReportsNotFound(admin_reportsId: string) {
  return compError({
    code: COMP_ERROR_CODES.ADMIN_REPORTS_NOT_FOUND,
    details: { admin_reportsId },
  });
}

export function adminReportsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return compError({
    code: COMP_ERROR_CODES.ADMIN_REPORTS_INVALID_TRANSITION,
    details,
  });
}
