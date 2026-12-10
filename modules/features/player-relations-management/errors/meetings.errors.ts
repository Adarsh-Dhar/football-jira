import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function meetingsNotFound(meetingsId: string) {
  return relError({
    code: REL_ERROR_CODES.MEETINGS_NOT_FOUND,
    details: { meetingsId },
  });
}

export function meetingsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return relError({
    code: REL_ERROR_CODES.MEETINGS_INVALID_TRANSITION,
    details,
  });
}
