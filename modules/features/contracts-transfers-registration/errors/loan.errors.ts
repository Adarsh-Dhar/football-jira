import { ctrError } from "./error-factory.ts";
import { CTR_ERROR_CODES } from "./error-codes.ts";

export function loanNotFound(loanId: string) {
  return ctrError({
    code: CTR_ERROR_CODES.LOAN_NOT_FOUND,
    details: { loanId },
  });
}

export function loanInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ctrError({
    code: CTR_ERROR_CODES.LOAN_INVALID_TRANSITION,
    details,
  });
}
