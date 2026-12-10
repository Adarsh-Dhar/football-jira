import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function surveysNotFound(surveysId: string) {
  return relError({
    code: REL_ERROR_CODES.SURVEYS_NOT_FOUND,
    details: { surveysId },
  });
}

export function surveysInvalidTransition(
  details?: Record<string, unknown>,
) {
  return relError({
    code: REL_ERROR_CODES.SURVEYS_INVALID_TRANSITION,
    details,
  });
}
