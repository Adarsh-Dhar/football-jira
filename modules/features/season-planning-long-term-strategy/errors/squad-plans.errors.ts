import { seasonError } from "./error-factory.ts";
import { SEASON_ERROR_CODES } from "./error-codes.ts";

export function squadPlansNotFound(squad_plansId: string) {
  return seasonError({
    code: SEASON_ERROR_CODES.SQUAD_PLANS_NOT_FOUND,
    details: { squad_plansId },
  });
}

export function squadPlansInvalidTransition(
  details?: Record<string, unknown>,
) {
  return seasonError({
    code: SEASON_ERROR_CODES.SQUAD_PLANS_INVALID_TRANSITION,
    details,
  });
}
