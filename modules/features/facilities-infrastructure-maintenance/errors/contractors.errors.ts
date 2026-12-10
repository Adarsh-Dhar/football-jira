import { facError } from "./error-factory.ts";
import { FAC_ERROR_CODES } from "./error-codes.ts";

export function contractorsNotFound(contractorsId: string) {
  return facError({
    code: FAC_ERROR_CODES.CONTRACTORS_NOT_FOUND,
    details: { contractorsId },
  });
}

export function contractorsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return facError({
    code: FAC_ERROR_CODES.CONTRACTORS_INVALID_TRANSITION,
    details,
  });
}
