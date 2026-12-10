import { kitError } from "./error-factory.ts";
import { KIT_ERROR_CODES } from "./error-codes.ts";

export function matchdayKitPlansNotFound(matchday_kit_plansId: string) {
  return kitError({
    code: KIT_ERROR_CODES.MATCHDAY_KIT_PLANS_NOT_FOUND,
    details: { matchday_kit_plansId },
  });
}

export function matchdayKitPlansInvalidTransition(
  details?: Record<string, unknown>,
) {
  return kitError({
    code: KIT_ERROR_CODES.MATCHDAY_KIT_PLANS_INVALID_TRANSITION,
    details,
  });
}
