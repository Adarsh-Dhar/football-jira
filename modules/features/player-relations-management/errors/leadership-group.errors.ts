import { relError } from "./error-factory.ts";
import { REL_ERROR_CODES } from "./error-codes.ts";

export function leadershipGroupNotFound(leadership_groupId: string) {
  return relError({
    code: REL_ERROR_CODES.LEADERSHIP_GROUP_NOT_FOUND,
    details: { leadership_groupId },
  });
}

export function leadershipGroupInvalidTransition(
  details?: Record<string, unknown>,
) {
  return relError({
    code: REL_ERROR_CODES.LEADERSHIP_GROUP_INVALID_TRANSITION,
    details,
  });
}
