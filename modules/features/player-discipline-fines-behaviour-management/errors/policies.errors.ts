import { discError } from "./error-factory.ts";
import { DISC_ERROR_CODES } from "./error-codes.ts";

export function policiesNotFound(policiesId: string) {
  return discError({
    code: DISC_ERROR_CODES.POLICIES_NOT_FOUND,
    details: { policiesId },
  });
}

export function policiesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return discError({
    code: DISC_ERROR_CODES.POLICIES_INVALID_TRANSITION,
    details,
  });
}
