import { accomError } from "./error-factory.ts";
import { ACCOM_ERROR_CODES } from "./error-codes.ts";

export function familyTravelNotFound(family_travelId: string) {
  return accomError({
    code: ACCOM_ERROR_CODES.FAMILY_TRAVEL_NOT_FOUND,
    details: { family_travelId },
  });
}

export function familyTravelInvalidTransition(
  details?: Record<string, unknown>,
) {
  return accomError({
    code: ACCOM_ERROR_CODES.FAMILY_TRAVEL_INVALID_TRANSITION,
    details,
  });
}
