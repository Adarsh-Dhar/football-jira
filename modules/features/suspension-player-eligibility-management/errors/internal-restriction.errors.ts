import { eligError } from "./error-factory.ts";
import { ELIG_ERROR_CODES } from "./error-codes.ts";

export function internalRestrictionNotFound(restrictionId: string) {
  return eligError({
    code: ELIG_ERROR_CODES.INTERNAL_RESTRICTION_NOT_FOUND,
    details: { restrictionId },
  });
}

export function internalRestrictionInvalidTransition(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.INTERNAL_RESTRICTION_INVALID_TRANSITION,
    details,
  });
}
