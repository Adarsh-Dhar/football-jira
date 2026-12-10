import { tactError } from "./error-factory.ts";
import { TACT_ERROR_CODES } from "./error-codes.ts";

export function gamePlanNotFound(gamePlanId: string) {
  return tactError({
    code: TACT_ERROR_CODES.GAME_PLAN_NOT_FOUND,
    details: { gamePlanId },
  });
}

export function gamePlanInvalidTransition(
  details?: Record<string, unknown>,
) {
  return tactError({
    code: TACT_ERROR_CODES.GAME_PLAN_INVALID_TRANSITION,
    details,
  });
}
