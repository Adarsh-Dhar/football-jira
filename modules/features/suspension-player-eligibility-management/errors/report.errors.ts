import { eligError } from "./error-factory.ts";
import { ELIG_ERROR_CODES } from "./error-codes.ts";

export function reportNotFound(reportId: string) {
  return eligError({
    code: ELIG_ERROR_CODES.REPORT_NOT_FOUND,
    details: { reportId },
  });
}

export function reportInvalidTransition(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.REPORT_INVALID_TRANSITION,
    details,
  });
}
