import { coachError } from "./error-factory.ts";
import { COACH_ERROR_CODES } from "./error-codes.ts";

export function drillNotFound(drillId: string) {
  return coachError({
    code: COACH_ERROR_CODES.DRILL_NOT_FOUND,
    details: { drillId },
  });
}

export function drillInvalidStatus(
  details?: Record<string, unknown>,
) {
  return coachError({
    code: COACH_ERROR_CODES.DRILL_INVALID_STATUS,
    details,
  });
}
