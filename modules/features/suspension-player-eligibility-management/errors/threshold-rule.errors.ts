import { eligError } from "./error-factory.ts";
import { ELIG_ERROR_CODES } from "./error-codes.ts";

export function thresholdRuleNotFound(ruleId: string) {
  return eligError({
    code: ELIG_ERROR_CODES.THRESHOLD_RULE_NOT_FOUND,
    details: { ruleId },
  });
}

export function thresholdRuleInvalidTransition(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.THRESHOLD_RULE_INVALID_TRANSITION,
    details,
  });
}

export function thresholdRuleVersionConflict(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.THRESHOLD_RULE_VERSION_CONFLICT,
    details,
  });
}
