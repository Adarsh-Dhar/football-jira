import { facError } from "./error-factory.ts";
import { FAC_ERROR_CODES } from "./error-codes.ts";

export function inspectionsNotFound(inspectionsId: string) {
  return facError({
    code: FAC_ERROR_CODES.INSPECTIONS_NOT_FOUND,
    details: { inspectionsId },
  });
}

export function inspectionsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return facError({
    code: FAC_ERROR_CODES.INSPECTIONS_INVALID_TRANSITION,
    details,
  });
}
