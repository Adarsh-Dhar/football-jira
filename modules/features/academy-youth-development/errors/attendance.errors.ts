import { academyError } from "./error-factory.ts";
import { ACADEMY_ERROR_CODES } from "./error-codes.ts";

export function duplicateAttendance(
  details?: Record<string, unknown>,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.ATTENDANCE_ALREADY_RECORDED,
    details,
  });
}

export function invalidAttendanceStatus(status: string) {
  return academyError({
    code: ACADEMY_ERROR_CODES.ATTENDANCE_INVALID_STATUS,
    message: `Invalid attendance status: ${status}`,
    details: { status },
  });
}

export function attendanceRegisterMissing(
  sessionId: string,
) {
  return academyError({
    code: ACADEMY_ERROR_CODES.ATTENDANCE_REGISTER_MISSING,
    details: { sessionId },
  });
}
