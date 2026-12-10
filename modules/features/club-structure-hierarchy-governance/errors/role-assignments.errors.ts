import { govError } from "./error-factory.ts";
import { GOV_ERROR_CODES } from "./error-codes.ts";

export function roleAssignmentsNotFound(role_assignmentsId: string) {
  return govError({
    code: GOV_ERROR_CODES.ROLE_ASSIGNMENTS_NOT_FOUND,
    details: { role_assignmentsId },
  });
}

export function roleAssignmentsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return govError({
    code: GOV_ERROR_CODES.ROLE_ASSIGNMENTS_INVALID_TRANSITION,
    details,
  });
}
