import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function dinnerPlansNotFound(dinner_plansId: string) {
  return cultureError({
    code: CULTURE_ERROR_CODES.DINNER_PLANS_NOT_FOUND,
    details: { dinner_plansId },
  });
}

export function dinnerPlansInvalidTransition(
  details?: Record<string, unknown>,
) {
  return cultureError({
    code: CULTURE_ERROR_CODES.DINNER_PLANS_INVALID_TRANSITION,
    details,
  });
}
