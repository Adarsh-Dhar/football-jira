import { recruitError } from "./error-factory.ts";
import { RECRUIT_ERROR_CODES } from "./error-codes.ts";

export function shortlistsNotFound(shortlistsId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.SHORTLISTS_NOT_FOUND,
    details: { shortlistsId },
  });
}

export function shortlistsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.SHORTLISTS_INVALID_TRANSITION,
    details,
  });
}

export function shortlistsClosed(shortlistsId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.SHORTLISTS_CLOSED,
    details: { shortlistsId },
  });
}

export function shortlistTargetNotFound(
  shortlistsId: string,
  targetId: string,
) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.SHORTLISTS_TARGET_NOT_FOUND,
    details: { shortlistsId, targetId },
  });
}
