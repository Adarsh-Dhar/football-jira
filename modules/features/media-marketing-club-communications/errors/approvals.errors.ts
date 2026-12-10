import { mktgError } from "./error-factory.ts";
import { MKTG_ERROR_CODES } from "./error-codes.ts";

export function approvalsNotFound(approvalsId: string) {
  return mktgError({
    code: MKTG_ERROR_CODES.APPROVALS_NOT_FOUND,
    details: { approvalsId },
  });
}

export function approvalsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mktgError({
    code: MKTG_ERROR_CODES.APPROVALS_INVALID_TRANSITION,
    details,
  });
}
