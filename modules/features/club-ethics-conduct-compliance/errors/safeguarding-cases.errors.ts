import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function safeguardingCasesNotFound(safeguarding_casesId: string) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.SAFEGUARDING_CASES_NOT_FOUND,
    details: { safeguarding_casesId },
  });
}

export function safeguardingCasesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.SAFEGUARDING_CASES_INVALID_TRANSITION,
    details,
  });
}
