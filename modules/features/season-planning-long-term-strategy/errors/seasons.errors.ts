import { seasonError } from "./error-factory.ts";
import { SEASON_ERROR_CODES } from "./error-codes.ts";

export function seasonsNotFound(seasonsId: string) {
  return seasonError({
    code: SEASON_ERROR_CODES.SEASONS_NOT_FOUND,
    details: { seasonsId },
  });
}

export function seasonsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return seasonError({
    code: SEASON_ERROR_CODES.SEASONS_INVALID_TRANSITION,
    details,
  });
}
