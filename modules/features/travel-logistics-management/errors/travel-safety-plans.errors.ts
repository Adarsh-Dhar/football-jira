import { logiError } from "./error-factory.ts";
import { LOGI_ERROR_CODES } from "./error-codes.ts";

export function travelSafetyPlansNotFound(travel_safety_plansId: string) {
  return logiError({
    code: LOGI_ERROR_CODES.TRAVEL_SAFETY_PLANS_NOT_FOUND,
    details: { travel_safety_plansId },
  });
}

export function travelSafetyPlansInvalidTransition(
  details?: Record<string, unknown>,
) {
  return logiError({
    code: LOGI_ERROR_CODES.TRAVEL_SAFETY_PLANS_INVALID_TRANSITION,
    details,
  });
}
