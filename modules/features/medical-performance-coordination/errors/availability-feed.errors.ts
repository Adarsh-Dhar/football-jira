import { medpError } from "./error-factory.ts";
import { MEDP_ERROR_CODES } from "./error-codes.ts";

export function availabilityFeedNotFound(entryId: string) {
  return medpError({
    code: MEDP_ERROR_CODES.AVAILABILITY_FEED_NOT_FOUND,
    details: { entryId },
  });
}

export function availabilityFeedInvalidTransition(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.AVAILABILITY_FEED_INVALID_TRANSITION,
    details,
  });
}
