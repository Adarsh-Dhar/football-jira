import { secError } from "./error-factory.ts";
import { SEC_ERROR_CODES } from "./error-codes.ts";

export function proceduresNotFound(proceduresId: string) {
  return secError({
    code: SEC_ERROR_CODES.PROCEDURES_NOT_FOUND,
    details: { proceduresId },
  });
}

export function proceduresInvalidTransition(
  details?: Record<string, unknown>,
) {
  return secError({
    code: SEC_ERROR_CODES.PROCEDURES_INVALID_TRANSITION,
    details,
  });
}
