import { medpError } from "./error-factory.ts";
import { MEDP_ERROR_CODES } from "./error-codes.ts";

export function screeningScheduleNotFound(scheduleId: string) {
  return medpError({
    code: MEDP_ERROR_CODES.SCREENING_SCHEDULE_NOT_FOUND,
    details: { scheduleId },
  });
}

export function screeningScheduleInvalidTransition(
  details?: Record<string, unknown>,
) {
  return medpError({
    code: MEDP_ERROR_CODES.SCREENING_SCHEDULE_INVALID_TRANSITION,
    details,
  });
}
