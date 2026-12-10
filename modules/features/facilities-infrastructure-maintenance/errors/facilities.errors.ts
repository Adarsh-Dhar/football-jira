import { facError } from "./error-factory.ts";
import { FAC_ERROR_CODES } from "./error-codes.ts";

export function facilitiesNotFound(facilitiesId: string) {
  return facError({
    code: FAC_ERROR_CODES.FACILITIES_NOT_FOUND,
    details: { facilitiesId },
  });
}

export function facilitiesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return facError({
    code: FAC_ERROR_CODES.FACILITIES_INVALID_TRANSITION,
    details,
  });
}
