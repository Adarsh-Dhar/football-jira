import { automError } from "./error-factory.ts";
import { AUTOM_ERROR_CODES } from "./error-codes.ts";

export function automationRulesNotFound(automation_rulesId: string) {
  return automError({
    code: AUTOM_ERROR_CODES.AUTOMATION_RULES_NOT_FOUND,
    details: { automation_rulesId },
  });
}

export function automationRulesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return automError({
    code: AUTOM_ERROR_CODES.AUTOMATION_RULES_INVALID_TRANSITION,
    details,
  });
}
