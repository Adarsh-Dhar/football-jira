import { discError } from "./error-factory.ts";
import { DISC_ERROR_CODES } from "./error-codes.ts";

export function appealsNotFound(appealsId: string) {
  return discError({
    code: DISC_ERROR_CODES.APPEALS_NOT_FOUND,
    details: { appealsId },
  });
}

export function appealsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return discError({
    code: DISC_ERROR_CODES.APPEALS_INVALID_TRANSITION,
    details,
  });
}
