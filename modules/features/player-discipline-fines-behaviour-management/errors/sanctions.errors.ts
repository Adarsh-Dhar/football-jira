import { discError } from "./error-factory.ts";
import { DISC_ERROR_CODES } from "./error-codes.ts";

export function sanctionsNotFound(sanctionsId: string) {
  return discError({
    code: DISC_ERROR_CODES.SANCTIONS_NOT_FOUND,
    details: { sanctionsId },
  });
}

export function sanctionsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return discError({
    code: DISC_ERROR_CODES.SANCTIONS_INVALID_TRANSITION,
    details,
  });
}
