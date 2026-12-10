import { facError } from "./error-factory.ts";
import { FAC_ERROR_CODES } from "./error-codes.ts";

export function cleaningSchedulesNotFound(cleaning_schedulesId: string) {
  return facError({
    code: FAC_ERROR_CODES.CLEANING_SCHEDULES_NOT_FOUND,
    details: { cleaning_schedulesId },
  });
}

export function cleaningSchedulesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return facError({
    code: FAC_ERROR_CODES.CLEANING_SCHEDULES_INVALID_TRANSITION,
    details,
  });
}
