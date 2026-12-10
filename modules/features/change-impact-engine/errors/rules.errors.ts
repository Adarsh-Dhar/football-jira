import { impactError } from "./error-factory.ts";
import { IMPACT_ERROR_CODES } from "./error-codes.ts";

export function ruleNotFound(ruleId: string) {
  return impactError({
    code: IMPACT_ERROR_CODES.RULE_NOT_FOUND,
    details: { ruleId },
  });
}

export function ruleInvalidStatus(from: string, to: string) {
  return impactError({
    code: IMPACT_ERROR_CODES.RULE_INVALID_STATUS,
    message: `Cannot transition rule from ${from} to ${to}`,
    details: { from, to },
  });
}

export function ruleApprovalRequired(ruleId: string) {
  return impactError({
    code: IMPACT_ERROR_CODES.RULE_APPROVAL_REQUIRED,
    details: { ruleId },
  });
}
