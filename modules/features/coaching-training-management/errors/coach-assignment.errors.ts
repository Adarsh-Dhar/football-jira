import { coachError } from "./error-factory.ts";
import { COACH_ERROR_CODES } from "./error-codes.ts";

export function coachAssignmentNotFound(assignmentId: string) {
  return coachError({
    code: COACH_ERROR_CODES.COACH_ASSIGNMENT_NOT_FOUND,
    details: { assignmentId },
  });
}

export function coachAssignmentInvalidStatus(
  details?: Record<string, unknown>,
) {
  return coachError({
    code: COACH_ERROR_CODES.COACH_ASSIGNMENT_INVALID_STATUS,
    details,
  });
}

export function coachAssignmentSessionNotFound(sessionId: string) {
  return coachError({
    code: COACH_ERROR_CODES.COACH_ASSIGNMENT_SESSION_NOT_FOUND,
    details: { sessionId },
  });
}
