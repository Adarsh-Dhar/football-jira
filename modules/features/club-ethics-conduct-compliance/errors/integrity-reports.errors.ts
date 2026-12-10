import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function integrityReportsNotFound(integrity_reportsId: string) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.INTEGRITY_REPORTS_NOT_FOUND,
    details: { integrity_reportsId },
  });
}

export function integrityReportsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.INTEGRITY_REPORTS_INVALID_TRANSITION,
    details,
  });
}
