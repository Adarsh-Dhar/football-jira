import { injuryError } from "./error-factory.ts";
import { INJURY_ERROR_CODES } from "./error-codes.ts";

export function staffAssignmentNotFound(assignmentId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.STAFF_ASSIGNMENT_NOT_FOUND,
    details: { assignmentId },
  });
}

export function staffAssignmentInvalidTransition(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.STAFF_ASSIGNMENT_INVALID_TRANSITION,
    details,
  });
}

export function staffAssignmentInjuryNotFound(injuryId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.STAFF_ASSIGNMENT_INJURY_NOT_FOUND,
    details: { injuryId },
  });
}
