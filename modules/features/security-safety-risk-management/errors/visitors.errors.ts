import { secError } from "./error-factory.ts";
import { SEC_ERROR_CODES } from "./error-codes.ts";

export function visitorsNotFound(visitorsId: string) {
  return secError({
    code: SEC_ERROR_CODES.VISITORS_NOT_FOUND,
    details: { visitorsId },
  });
}

export function visitorsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return secError({
    code: SEC_ERROR_CODES.VISITORS_INVALID_TRANSITION,
    details,
  });
}
