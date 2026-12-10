import { injuryError } from "./error-factory.ts";
import { INJURY_ERROR_CODES } from "./error-codes.ts";

export function rehabSessionNotFound(sessionId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.REHAB_SESSION_NOT_FOUND,
    details: { sessionId },
  });
}

export function rehabSessionInvalidTransition(
  details?: Record<string, unknown>,
) {
  return injuryError({
    code: INJURY_ERROR_CODES.REHAB_SESSION_INVALID_TRANSITION,
    details,
  });
}

export function rehabSessionPlanNotFound(planId: string) {
  return injuryError({
    code: INJURY_ERROR_CODES.REHAB_SESSION_PLAN_NOT_FOUND,
    details: { rehabPlanId: planId },
  });
}
