import { eligError } from "./error-factory.ts";
import { ELIG_ERROR_CODES } from "./error-codes.ts";

export function appealNotFound(appealId: string) {
  return eligError({
    code: ELIG_ERROR_CODES.APPEAL_NOT_FOUND,
    details: { appealId },
  });
}

export function appealInvalidTransition(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.APPEAL_INVALID_TRANSITION,
    details,
  });
}

export function appealDeadlinePassed(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.APPEAL_DEADLINE_PASSED,
    details,
  });
}

export function appealDuplicate(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.APPEAL_DUPLICATE,
    details,
  });
}
