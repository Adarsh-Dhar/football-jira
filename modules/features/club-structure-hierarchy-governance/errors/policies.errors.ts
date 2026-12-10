import { govError } from "./error-factory.ts";
import { GOV_ERROR_CODES } from "./error-codes.ts";

export function policiesNotFound(policiesId: string) {
  return govError({
    code: GOV_ERROR_CODES.POLICIES_NOT_FOUND,
    details: { policiesId },
  });
}

export function policiesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return govError({
    code: GOV_ERROR_CODES.POLICIES_INVALID_TRANSITION,
    details,
  });
}
