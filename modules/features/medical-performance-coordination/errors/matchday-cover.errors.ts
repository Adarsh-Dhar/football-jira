import { medpError } from "./error-factory.ts";
import { MEDP_ERROR_CODES } from "./error-codes.ts";

export function matchdayCoverNotFound(coverId: string) {
  return medpError({
    code: MEDP_ERROR_CODES.MATCHDAY_COVER_NOT_FOUND,
    details: { coverId },
  });
}

export function matchdayCoverInvalidTransition(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.MATCHDAY_COVER_INVALID_TRANSITION,
    details,
  });
}

export function matchdayCoverStaffRequired(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.MATCHDAY_COVER_STAFF_REQUIRED,
    details,
  });
}
