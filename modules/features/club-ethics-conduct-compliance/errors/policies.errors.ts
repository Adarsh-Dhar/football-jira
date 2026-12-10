import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function policiesNotFound(policiesId: string) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.POLICIES_NOT_FOUND,
    details: { policiesId },
  });
}

export function policiesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.POLICIES_INVALID_TRANSITION,
    details,
  });
}
