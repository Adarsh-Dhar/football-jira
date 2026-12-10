import { logiError } from "./error-factory.ts";
import { LOGI_ERROR_CODES } from "./error-codes.ts";

export function tripsNotFound(tripsId: string) {
  return logiError({
    code: LOGI_ERROR_CODES.TRIPS_NOT_FOUND,
    details: { tripsId },
  });
}

export function tripsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return logiError({
    code: LOGI_ERROR_CODES.TRIPS_INVALID_TRANSITION,
    details,
  });
}
