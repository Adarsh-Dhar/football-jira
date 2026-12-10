import { injuryError } from "./error-factory.ts";
import { INJURY_ERROR_CODES } from "./error-codes.ts";

export function rehabPlanNotFound(planId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.REHAB_PLAN_NOT_FOUND,
    details: { planId },
  });
}

export function rehabPlanInvalidTransition(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.REHAB_PLAN_INVALID_TRANSITION,
    details,
  });
}

export function rehabPlanInjuryNotFound(injuryId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.REHAB_PLAN_INJURY_NOT_FOUND,
    details: { injuryId },
  });
}
