import { mktgError } from "./error-factory.ts";
import { MKTG_ERROR_CODES } from "./error-codes.ts";

export function interviewsNotFound(interviewsId: string) {
  return mktgError({
    code: MKTG_ERROR_CODES.INTERVIEWS_NOT_FOUND,
    details: { interviewsId },
  });
}

export function interviewsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mktgError({
    code: MKTG_ERROR_CODES.INTERVIEWS_INVALID_TRANSITION,
    details,
  });
}
