import { injuryError } from "./error-factory.ts";
import { INJURY_ERROR_CODES } from "./error-codes.ts";

export function treatmentPlanNotFound(planId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.TREATMENT_PLAN_NOT_FOUND,
    details: { planId },
  });
}

export function treatmentPlanInvalidTransition(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.TREATMENT_PLAN_INVALID_TRANSITION,
    details,
  });
}

export function treatmentPlanInjuryNotFound(injuryId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.TREATMENT_PLAN_INJURY_NOT_FOUND,
    details: { injuryId },
  });
}
