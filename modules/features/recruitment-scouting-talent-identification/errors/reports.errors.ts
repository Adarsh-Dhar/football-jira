import { recruitError } from "./error-factory.ts";
import { RECRUIT_ERROR_CODES } from "./error-codes.ts";

export function reportsNotFound(reportsId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.REPORTS_NOT_FOUND,
    details: { reportsId },
  });
}

export function reportsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.REPORTS_INVALID_TRANSITION,
    details,
  });
}
