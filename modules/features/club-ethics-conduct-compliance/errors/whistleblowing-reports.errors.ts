import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function whistleblowingReportsNotFound(whistleblowing_reportsId: string) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.WHISTLEBLOWING_REPORTS_NOT_FOUND,
    details: { whistleblowing_reportsId },
  });
}

export function whistleblowingReportsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.WHISTLEBLOWING_REPORTS_INVALID_TRANSITION,
    details,
  });
}
