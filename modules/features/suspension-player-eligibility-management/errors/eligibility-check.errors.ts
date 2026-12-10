import { eligError } from "./error-factory.ts";
import { ELIG_ERROR_CODES } from "./error-codes.ts";

export function eligibilityCheckNotFound(checkId: string) {
  return eligError({
    code: ELIG_ERROR_CODES.ELIGIBILITY_CHECK_NOT_FOUND,
    details: { checkId },
  });
}

export function eligibilityCheckInvalidTransition(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.ELIGIBILITY_CHECK_INVALID_TRANSITION,
    details,
  });
}
