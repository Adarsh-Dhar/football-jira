import { logiError } from "./error-factory.ts";
import { LOGI_ERROR_CODES } from "./error-codes.ts";

export function bookingsNotFound(bookingsId: string) {
  return logiError({
    code: LOGI_ERROR_CODES.BOOKINGS_NOT_FOUND,
    details: { bookingsId },
  });
}

export function bookingsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return logiError({
    code: LOGI_ERROR_CODES.BOOKINGS_INVALID_TRANSITION,
    details,
  });
}
