import { secError } from "./error-factory.ts";
import { SEC_ERROR_CODES } from "./error-codes.ts";

export function inspectionsNotFound(inspectionsId: string) {
  return secError({
    code: SEC_ERROR_CODES.INSPECTIONS_NOT_FOUND,
    details: { inspectionsId },
  });
}

export function inspectionsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return secError({
    code: SEC_ERROR_CODES.INSPECTIONS_INVALID_TRANSITION,
    details,
  });
}
