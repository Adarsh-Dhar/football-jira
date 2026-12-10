import { injuryError } from "./error-factory.ts";
import { INJURY_ERROR_CODES } from "./error-codes.ts";

export function availabilityNotFound(availabilityId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.AVAILABILITY_NOT_FOUND,
    details: { availabilityId },
  });
}

export function availabilityInvalidStatus(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.AVAILABILITY_INVALID_STATUS,
    details,
  });
}

export function availabilityInvalidTransition(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.AVAILABILITY_INVALID_TRANSITION,
    details,
  });
}
