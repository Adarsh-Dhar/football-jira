import { eligError } from "./error-factory.ts";
import { ELIG_ERROR_CODES } from "./error-codes.ts";

export function suspensionNotFound(suspensionId: string) {
  return eligError({
    code: ELIG_ERROR_CODES.SUSPENSION_NOT_FOUND,
    details: { suspensionId },
  });
}

export function suspensionInvalidTransition(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.SUSPENSION_INVALID_TRANSITION,
    details,
  });
}

export function suspensionRuleNotFound(
  details?: Record<string, unknown>,
) {
  return eligError({
    code: ELIG_ERROR_CODES.SUSPENSION_RULE_NOT_FOUND,
    details,
  });
}
