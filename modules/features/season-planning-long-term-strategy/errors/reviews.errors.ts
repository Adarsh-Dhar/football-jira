import { seasonError } from "./error-factory.ts";
import { SEASON_ERROR_CODES } from "./error-codes.ts";

export function reviewsNotFound(reviewsId: string) {
  return seasonError({
    code: SEASON_ERROR_CODES.REVIEWS_NOT_FOUND,
    details: { reviewsId },
  });
}

export function reviewsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return seasonError({
    code: SEASON_ERROR_CODES.REVIEWS_INVALID_TRANSITION,
    details,
  });
}
