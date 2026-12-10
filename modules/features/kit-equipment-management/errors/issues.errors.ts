import { kitError } from "./error-factory.ts";
import { KIT_ERROR_CODES } from "./error-codes.ts";

export function issuesNotFound(issuesId: string) {
  return kitError({
    code: KIT_ERROR_CODES.ISSUES_NOT_FOUND,
    details: { issuesId },
  });
}

export function issuesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return kitError({
    code: KIT_ERROR_CODES.ISSUES_INVALID_TRANSITION,
    details,
  });
}
