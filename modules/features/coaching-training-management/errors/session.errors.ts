import { coachError } from "./error-factory.ts";
import { COACH_ERROR_CODES } from "./error-codes.ts";

export function sessionNotFound(sessionId: string) {
  return coachError({
    code: COACH_ERROR_CODES.SESSION_NOT_FOUND,
    details: { sessionId },
  });
}

export function sessionInvalidStatus(
  details?: Record<string, unknown>,
) {
  return coachError({
    code: COACH_ERROR_CODES.SESSION_INVALID_STATUS,
    details,
  });
}
