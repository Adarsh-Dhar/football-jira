import { compError } from "./error-factory.ts";
import { COMP_ERROR_CODES } from "./error-codes.ts";

export function competitionRulesNotFound(competition_rulesId: string) {
  return compError({
    code: COMP_ERROR_CODES.COMPETITION_RULES_NOT_FOUND,
    details: { competition_rulesId },
  });
}

export function competitionRulesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return compError({
    code: COMP_ERROR_CODES.COMPETITION_RULES_INVALID_TRANSITION,
    details,
  });
}
