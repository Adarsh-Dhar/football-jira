import { tactError } from "./error-factory.ts";
import { TACT_ERROR_CODES } from "./error-codes.ts";

export function decisionNotFound(decisionId: string) {
  return tactError({
    code: TACT_ERROR_CODES.DECISION_NOT_FOUND,
    details: { decisionId },
  });
}

export function decisionInvalidTransition(
  details?: Record<string, unknown>,
) {
  return tactError({
    code: TACT_ERROR_CODES.DECISION_INVALID_TRANSITION,
    details,
  });
}

export function decisionNotEditable(
  details?: Record<string, unknown>,
) {
  return tactError({
    code: TACT_ERROR_CODES.DECISION_NOT_EDITABLE,
    details,
  });
}
