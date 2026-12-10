import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function performanceReviewsNotFound(performance_reviewsId: string) {
  return hrError({
    code: HR_ERROR_CODES.PERFORMANCE_REVIEWS_NOT_FOUND,
    details: { performance_reviewsId },
  });
}

export function performanceReviewsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return hrError({
    code: HR_ERROR_CODES.PERFORMANCE_REVIEWS_INVALID_TRANSITION,
    details,
  });
}
