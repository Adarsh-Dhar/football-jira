import { perfError } from "./error-factory.ts";
import { PERF_ERROR_CODES } from "./error-codes.ts";

export function reviewMeetingNotFound(reviewMeetingId: string) {
  return perfError({
    code: PERF_ERROR_CODES.REVIEW_MEETING_NOT_FOUND,
    details: { reviewMeetingId },
  });
}

export function reviewMeetingInvalidTransition(
  details?: Record<string, unknown>,
) {
  return perfError({
    code: PERF_ERROR_CODES.REVIEW_MEETING_INVALID_TRANSITION,
    details,
  });
}
