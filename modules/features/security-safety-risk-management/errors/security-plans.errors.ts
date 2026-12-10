import { secError } from "./error-factory.ts";
import { SEC_ERROR_CODES } from "./error-codes.ts";

export function securityPlansNotFound(security_plansId: string) {
  return secError({
    code: SEC_ERROR_CODES.SECURITY_PLANS_NOT_FOUND,
    details: { security_plansId },
  });
}

export function securityPlansInvalidTransition(
  details?: Record<string, unknown>,
) {
  return secError({
    code: SEC_ERROR_CODES.SECURITY_PLANS_INVALID_TRANSITION,
    details,
  });
}
