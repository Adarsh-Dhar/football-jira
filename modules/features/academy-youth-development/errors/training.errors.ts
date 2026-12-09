import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function trainingSessionNotFound(
  sessionId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.TRAINING_SESSION_NOT_FOUND,
    details: { sessionId },
  });
}

export function conflictingTrainingSchedule(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.TRAINING_SESSION_CONFLICT,
    details,
  });
}

export function trainingSessionCancelled(
  sessionId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.TRAINING_SESSION_CANCELLED,
    details: { sessionId },
  });
}
