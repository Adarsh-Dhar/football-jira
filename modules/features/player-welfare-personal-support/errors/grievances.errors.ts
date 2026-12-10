import { welfError } from "./error-factory.ts";
import { WELF_ERROR_CODES } from "./error-codes.ts";

export function grievancesNotFound(grievancesId: string) {
  return welfError({
    code: WELF_ERROR_CODES.GRIEVANCES_NOT_FOUND,
    details: { grievancesId },
  });
}

export function grievancesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return welfError({
    code: WELF_ERROR_CODES.GRIEVANCES_INVALID_TRANSITION,
    details,
  });
}
