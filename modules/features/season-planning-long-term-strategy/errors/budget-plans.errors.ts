import { seasonError } from "./error-factory.ts";
import { SEASON_ERROR_CODES } from "./error-codes.ts";

export function budgetPlansNotFound(budget_plansId: string) {
  return seasonError({
    code: SEASON_ERROR_CODES.BUDGET_PLANS_NOT_FOUND,
    details: { budget_plansId },
  });
}

export function budgetPlansInvalidTransition(
  details?: Record<string, unknown>,
) {
  return seasonError({
    code: SEASON_ERROR_CODES.BUDGET_PLANS_INVALID_TRANSITION,
    details,
  });
}
