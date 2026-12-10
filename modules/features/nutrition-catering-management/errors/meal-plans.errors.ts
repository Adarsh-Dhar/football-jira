import { nutrError } from "./error-factory.ts";
import { NUTR_ERROR_CODES } from "./error-codes.ts";

export function mealPlansNotFound(meal_plansId: string) {
  return nutrError({
    code: NUTR_ERROR_CODES.MEAL_PLANS_NOT_FOUND,
    details: { meal_plansId },
  });
}

export function mealPlansInvalidTransition(
  details?: Record<string, unknown>,
) {
  return nutrError({
    code: NUTR_ERROR_CODES.MEAL_PLANS_INVALID_TRANSITION,
    details,
  });
}
