import { secError } from "./error-factory.ts";
import { SEC_ERROR_CODES } from "./error-codes.ts";

export function risksNotFound(risksId: string) {
  return secError({
    code: SEC_ERROR_CODES.RISKS_NOT_FOUND,
    details: { risksId },
  });
}

export function risksInvalidTransition(
  details?: Record<string, unknown>,
) {
  return secError({
    code: SEC_ERROR_CODES.RISKS_INVALID_TRANSITION,
    details,
  });
}
