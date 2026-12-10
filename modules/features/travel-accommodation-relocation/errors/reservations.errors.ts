import { accomError } from "./error-factory.ts";
import { ACCOM_ERROR_CODES } from "./error-codes.ts";

export function reservationsNotFound(reservationsId: string) {
  return accomError({
    code: ACCOM_ERROR_CODES.RESERVATIONS_NOT_FOUND,
    details: { reservationsId },
  });
}

export function reservationsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return accomError({
    code: ACCOM_ERROR_CODES.RESERVATIONS_INVALID_TRANSITION,
    details,
  });
}
