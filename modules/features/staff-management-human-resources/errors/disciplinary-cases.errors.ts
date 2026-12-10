import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function disciplinaryCasesNotFound(disciplinary_casesId: string) {
  return hrError({
    code: HR_ERROR_CODES.DISCIPLINARY_CASES_NOT_FOUND,
    details: { disciplinary_casesId },
  });
}

export function disciplinaryCasesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return hrError({
    code: HR_ERROR_CODES.DISCIPLINARY_CASES_INVALID_TRANSITION,
    details,
  });
}
