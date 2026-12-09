import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function coachNotFound(coachId: string) {
  return academyError({
    code: ACADEMY_ERROR_CODES.COACH_NOT_FOUND,
    details: { coachId },
  });
}

export function unverifiedCoachQualification(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.COACH_QUALIFICATION_UNVERIFIED,
    details,
  });
}

export function invalidCoachAssignment(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.COACH_ASSIGNMENT_INVALID,
    details,
  });
}
