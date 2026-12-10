import { facError } from "./error-factory.ts";
import { FAC_ERROR_CODES } from "./error-codes.ts";

export function bookingsNotFound(bookingsId: string) {
  return facError({
    code: FAC_ERROR_CODES.BOOKINGS_NOT_FOUND,
    details: { bookingsId },
  });
}

export function bookingsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return facError({
    code: FAC_ERROR_CODES.BOOKINGS_INVALID_TRANSITION,
    details,
  });
}
