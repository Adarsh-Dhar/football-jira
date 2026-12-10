import { tactError } from "./error-factory.ts";
import { TACT_ERROR_CODES } from "./error-codes.ts";

export function lineupNotFound(lineupId: string) {
  return tactError({
    code: TACT_ERROR_CODES.LINEUP_NOT_FOUND,
    details: { lineupId },
  });
}

export function lineupInvalidTransition(
  details?: Record<string, unknown>,
) {
  return tactError({
    code: TACT_ERROR_CODES.LINEUP_INVALID_TRANSITION,
    details,
  });
}

export function lineupPlanNotEditable(
  details?: Record<string, unknown>,
) {
  return tactError({
    code: TACT_ERROR_CODES.LINEUP_PLAN_NOT_EDITABLE,
    details,
  });
}
