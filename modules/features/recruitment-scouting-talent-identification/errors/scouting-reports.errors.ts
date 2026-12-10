import { recruitError } from "./error-factory.ts";
import { RECRUIT_ERROR_CODES } from "./error-codes.ts";

export function scoutingReportsNotFound(scouting_reportsId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.SCOUTING_REPORTS_NOT_FOUND,
    details: { scouting_reportsId },
  });
}

export function scoutingReportsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.SCOUTING_REPORTS_INVALID_TRANSITION,
    details,
  });
}
