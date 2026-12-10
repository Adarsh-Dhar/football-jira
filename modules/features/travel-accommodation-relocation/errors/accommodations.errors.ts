import { accomError } from "./error-factory.ts";
import { ACCOM_ERROR_CODES } from "./error-codes.ts";

export function accommodationsNotFound(accommodationsId: string) {
  return accomError({
    code: ACCOM_ERROR_CODES.ACCOMMODATIONS_NOT_FOUND,
    details: { accommodationsId },
  });
}

export function accommodationsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return accomError({
    code: ACCOM_ERROR_CODES.ACCOMMODATIONS_INVALID_TRANSITION,
    details,
  });
}
