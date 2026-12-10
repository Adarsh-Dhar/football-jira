import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function rsvpsNotFound(rsvpsId: string) {
  return cultureError({
    code: CULTURE_ERROR_CODES.RSVPS_NOT_FOUND,
    details: { rsvpsId },
  });
}

export function rsvpsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return cultureError({
    code: CULTURE_ERROR_CODES.RSVPS_INVALID_TRANSITION,
    details,
  });
}
