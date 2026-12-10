import { mktgError } from "./error-factory.ts";
import { MKTG_ERROR_CODES } from "./error-codes.ts";

export function crisisCasesNotFound(crisis_casesId: string) {
  return mktgError({
    code: MKTG_ERROR_CODES.CRISIS_CASES_NOT_FOUND,
    details: { crisis_casesId },
  });
}

export function crisisCasesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mktgError({
    code: MKTG_ERROR_CODES.CRISIS_CASES_INVALID_TRANSITION,
    details,
  });
}
