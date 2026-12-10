import { tactError } from "./error-factory.ts";
import { TACT_ERROR_CODES } from "./error-codes.ts";

export function videoSessionNotFound(sessionId: string) {
  return tactError({
    code: TACT_ERROR_CODES.VIDEO_SESSION_NOT_FOUND,
    details: { sessionId },
  });
}

export function videoSessionInvalidTransition(
  details?: Record<string, unknown>,
) {
  return tactError({
    code: TACT_ERROR_CODES.VIDEO_SESSION_INVALID_TRANSITION,
    details,
  });
}
