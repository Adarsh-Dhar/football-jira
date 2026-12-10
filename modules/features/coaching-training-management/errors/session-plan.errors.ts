import { coachError } from "./error-factory.ts";
import { COACH_ERROR_CODES } from "./error-codes.ts";

export function sessionPlanNotFound(planId: string) {
  return coachError({
    code: COACH_ERROR_CODES.SESSION_PLAN_NOT_FOUND,
    details: { planId },
  });
}

export function sessionPlanInvalidStatus(
  details?: Record<string, unknown>,
) {
  return coachError({
    code: COACH_ERROR_CODES.SESSION_PLAN_INVALID_STATUS,
    details,
  });
}

export function sessionPlanSessionNotFound(sessionId: string) {
  return coachError({
    code: COACH_ERROR_CODES.SESSION_PLAN_SESSION_NOT_FOUND,
    details: { sessionId },
  });
}
