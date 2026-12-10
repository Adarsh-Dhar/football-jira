import { logiError } from "./error-factory.ts";
import { LOGI_ERROR_CODES } from "./error-codes.ts";

export function itinerariesNotFound(itinerariesId: string) {
  return logiError({
    code: LOGI_ERROR_CODES.ITINERARIES_NOT_FOUND,
    details: { itinerariesId },
  });
}

export function itinerariesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return logiError({
    code: LOGI_ERROR_CODES.ITINERARIES_INVALID_TRANSITION,
    details,
  });
}
