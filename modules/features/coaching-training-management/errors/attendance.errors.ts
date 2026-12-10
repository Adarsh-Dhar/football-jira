import { coachError } from "./error-factory.ts";
import { COACH_ERROR_CODES } from "./error-codes.ts";

export function attendanceNotFound(attendanceId: string) {
  return coachError({
    code: COACH_ERROR_CODES.ATTENDANCE_NOT_FOUND,
    details: { attendanceId },
  });
}

export function attendanceSessionNotFound(sessionId: string) {
  return coachError({
    code: COACH_ERROR_CODES.ATTENDANCE_SESSION_NOT_FOUND,
    details: { sessionId },
  });
}

export function attendanceDuplicate(
  details?: Record<string, unknown>,
) {
  return coachError({
    code: COACH_ERROR_CODES.ATTENDANCE_DUPLICATE,
    details,
  });
}

export function attendanceSessionCancelled(
  details?: Record<string, unknown>,
) {
  return coachError({
    code: COACH_ERROR_CODES.ATTENDANCE_SESSION_CANCELLED,
    details,
  });
}
