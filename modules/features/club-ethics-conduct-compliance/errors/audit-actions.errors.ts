import { ethicsError } from "./error-factory.ts";
import { ETHICS_ERROR_CODES } from "./error-codes.ts";

export function auditActionsNotFound(audit_actionsId: string) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.AUDIT_ACTIONS_NOT_FOUND,
    details: { audit_actionsId },
  });
}

export function auditActionsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ethicsError({
    code: ETHICS_ERROR_CODES.AUDIT_ACTIONS_INVALID_TRANSITION,
    details,
  });
}
