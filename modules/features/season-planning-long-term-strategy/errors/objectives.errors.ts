import { seasonError } from "./error-factory.ts";
import { SEASON_ERROR_CODES } from "./error-codes.ts";

export function objectivesNotFound(objectivesId: string) {
  return seasonError({
    code: SEASON_ERROR_CODES.OBJECTIVES_NOT_FOUND,
    details: { objectivesId },
  });
}

export function objectivesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return seasonError({
    code: SEASON_ERROR_CODES.OBJECTIVES_INVALID_TRANSITION,
    details,
  });
}
