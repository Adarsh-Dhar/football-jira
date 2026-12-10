import { nutrError } from "./error-factory.ts";
import { NUTR_ERROR_CODES } from "./error-codes.ts";

export function supplementApprovalsNotFound(supplement_approvalsId: string) {
  return nutrError({
    code: NUTR_ERROR_CODES.SUPPLEMENT_APPROVALS_NOT_FOUND,
    details: { supplement_approvalsId },
  });
}

export function supplementApprovalsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return nutrError({
    code: NUTR_ERROR_CODES.SUPPLEMENT_APPROVALS_INVALID_TRANSITION,
    details,
  });
}
