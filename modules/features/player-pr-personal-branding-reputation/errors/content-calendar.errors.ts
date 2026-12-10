import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function contentCalendarNotFound(content_calendarId: string) {
  return pprError({
    code: PPR_ERROR_CODES.CONTENT_CALENDAR_NOT_FOUND,
    details: { content_calendarId },
  });
}

export function contentCalendarInvalidTransition(
  details?: Record<string, unknown>,
) {
  return pprError({
    code: PPR_ERROR_CODES.CONTENT_CALENDAR_INVALID_TRANSITION,
    details,
  });
}
