import { recruitError } from "./error-factory.ts";
import { RECRUIT_ERROR_CODES } from "./error-codes.ts";

export function scoutingAssignmentsNotFound(scouting_assignmentsId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.SCOUTING_ASSIGNMENTS_NOT_FOUND,
    details: { scouting_assignmentsId },
  });
}

export function scoutingAssignmentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.SCOUTING_ASSIGNMENTS_INVALID_TRANSITION,
    details,
  });
}
