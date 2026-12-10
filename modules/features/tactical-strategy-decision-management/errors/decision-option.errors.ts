import { tactError } from "./error-factory.ts";
import { TACT_ERROR_CODES } from "./error-codes.ts";

export function decisionOptionNotFound(optionId: string) {
  return tactError({
    code: TACT_ERROR_CODES.DECISION_OPTION_NOT_FOUND,
    details: { optionId },
  });
}

export function decisionOptionDecisionLocked(
  details?: Record<string, unknown>,
) {
  return tactError({
    code: TACT_ERROR_CODES.DECISION_OPTION_DECISION_LOCKED,
    details,
  });
}
