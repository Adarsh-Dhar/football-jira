import { accomError } from "./error-factory.ts";
import { ACCOM_ERROR_CODES } from "./error-codes.ts";

export function relocationCasesNotFound(relocation_casesId: string) {
  return accomError({
    code: ACCOM_ERROR_CODES.RELOCATION_CASES_NOT_FOUND,
    details: { relocation_casesId },
  });
}

export function relocationCasesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return accomError({
    code: ACCOM_ERROR_CODES.RELOCATION_CASES_INVALID_TRANSITION,
    details,
  });
}
