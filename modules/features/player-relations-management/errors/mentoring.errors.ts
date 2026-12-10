import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function mentoringNotFound(mentoringId: string) {
  return relError({
    code: REL_ERROR_CODES.MENTORING_NOT_FOUND,
    details: { mentoringId },
  });
}

export function mentoringInvalidTransition(
  details?: Record<string, unknown>,
) {
  return relError({
    code: REL_ERROR_CODES.MENTORING_INVALID_TRANSITION,
    details,
  });
}
