import { compError } from "./error-factory.ts";
import { COMP_ERROR_CODES } from "./error-codes.ts";

export function eligibilityChecksNotFound(eligibility_checksId: string) {
  return compError({
    code: COMP_ERROR_CODES.ELIGIBILITY_CHECKS_NOT_FOUND,
    details: { eligibility_checksId },
  });
}

export function eligibilityChecksInvalidTransition(
  details?: Record<string, unknown>,
) {
  return compError({
    code: COMP_ERROR_CODES.ELIGIBILITY_CHECKS_INVALID_TRANSITION,
    details,
  });
}
