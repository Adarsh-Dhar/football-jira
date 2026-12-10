import { recruitError } from "./error-factory.ts";
import { RECRUIT_ERROR_CODES } from "./error-codes.ts";

export function meetingsNotFound(meetingsId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.MEETINGS_NOT_FOUND,
    details: { meetingsId },
  });
}

export function meetingsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.MEETINGS_INVALID_TRANSITION,
    details,
  });
}
