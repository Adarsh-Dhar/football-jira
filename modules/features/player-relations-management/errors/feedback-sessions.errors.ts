import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function feedbackSessionsNotFound(feedback_sessionsId: string) {
  return relError({
    code: REL_ERROR_CODES.FEEDBACK_SESSIONS_NOT_FOUND,
    details: { feedback_sessionsId },
  });
}

export function feedbackSessionsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return relError({
    code: REL_ERROR_CODES.FEEDBACK_SESSIONS_INVALID_TRANSITION,
    details,
  });
}
