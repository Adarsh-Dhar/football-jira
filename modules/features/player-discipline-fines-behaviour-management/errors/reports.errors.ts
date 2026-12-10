import { discError } from "./error-factory.ts";
import { DISC_ERROR_CODES } from "./error-codes.ts";

export function reportsNotFound(reportsId: string) {
  return discError({
    code: DISC_ERROR_CODES.REPORTS_NOT_FOUND,
    details: { reportsId },
  });
}

export function reportsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return discError({
    code: DISC_ERROR_CODES.REPORTS_INVALID_TRANSITION,
    details,
  });
}
