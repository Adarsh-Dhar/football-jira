import { compError } from "./error-factory.ts";
import { COMP_ERROR_CODES } from "./error-codes.ts";

export function disciplinaryNoticesNotFound(disciplinary_noticesId: string) {
  return compError({
    code: COMP_ERROR_CODES.DISCIPLINARY_NOTICES_NOT_FOUND,
    details: { disciplinary_noticesId },
  });
}

export function disciplinaryNoticesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return compError({
    code: COMP_ERROR_CODES.DISCIPLINARY_NOTICES_INVALID_TRANSITION,
    details,
  });
}
