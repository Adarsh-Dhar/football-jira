import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function grievancesNotFound(grievancesId: string) {
  return hrError({
    code: HR_ERROR_CODES.GRIEVANCES_NOT_FOUND,
    details: { grievancesId },
  });
}

export function grievancesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return hrError({
    code: HR_ERROR_CODES.GRIEVANCES_INVALID_TRANSITION,
    details,
  });
}
