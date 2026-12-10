import { injuryError } from "./error-factory.ts";
import { INJURY_ERROR_CODES } from "./error-codes.ts";

export function assessmentNotFound(assessmentId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.ASSESSMENT_NOT_FOUND,
    details: { assessmentId },
  });
}

export function assessmentInvalidTransition(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.ASSESSMENT_INVALID_TRANSITION,
    details,
  });
}

export function assessmentInjuryNotFound(injuryId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.ASSESSMENT_INJURY_NOT_FOUND,
    details: { injuryId },
  });
}
