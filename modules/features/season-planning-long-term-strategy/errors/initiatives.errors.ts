import { seasonError } from "./error-factory.ts";
import { SEASON_ERROR_CODES } from "./error-codes.ts";

export function initiativesNotFound(initiativesId: string) {
  return seasonError({
    code: SEASON_ERROR_CODES.INITIATIVES_NOT_FOUND,
    details: { initiativesId },
  });
}

export function initiativesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return seasonError({
    code: SEASON_ERROR_CODES.INITIATIVES_INVALID_TRANSITION,
    details,
  });
}
