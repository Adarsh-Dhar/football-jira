import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function grievancesNotFound(grievancesId: string) {
  return relError({
    code: REL_ERROR_CODES.GRIEVANCES_NOT_FOUND,
    details: { grievancesId },
  });
}

export function grievancesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return relError({
    code: REL_ERROR_CODES.GRIEVANCES_INVALID_TRANSITION,
    details,
  });
}
