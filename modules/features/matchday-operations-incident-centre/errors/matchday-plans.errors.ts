import { mdayError } from "./error-factory.ts";
import { MDAY_ERROR_CODES } from "./error-codes.ts";

export function matchdayPlansNotFound(matchday_plansId: string) {
  return mdayError({
    code: MDAY_ERROR_CODES.MATCHDAY_PLANS_NOT_FOUND,
    details: { matchday_plansId },
  });
}

export function matchdayPlansInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mdayError({
    code: MDAY_ERROR_CODES.MATCHDAY_PLANS_INVALID_TRANSITION,
    details,
  });
}
