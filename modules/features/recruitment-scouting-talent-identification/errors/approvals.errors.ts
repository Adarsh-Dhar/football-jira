import { recruitError } from "./error-factory.ts";
import { RECRUIT_ERROR_CODES } from "./error-codes.ts";

export function approvalsNotFound(approvalsId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.APPROVALS_NOT_FOUND,
    details: { approvalsId },
  });
}

export function approvalsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.APPROVALS_INVALID_TRANSITION,
    details,
  });
}
