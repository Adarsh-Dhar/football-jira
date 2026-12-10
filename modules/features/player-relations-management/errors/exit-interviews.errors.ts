import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function exitInterviewsNotFound(exit_interviewsId: string) {
  return relError({
    code: REL_ERROR_CODES.EXIT_INTERVIEWS_NOT_FOUND,
    details: { exit_interviewsId },
  });
}

export function exitInterviewsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return relError({
    code: REL_ERROR_CODES.EXIT_INTERVIEWS_INVALID_TRANSITION,
    details,
  });
}
