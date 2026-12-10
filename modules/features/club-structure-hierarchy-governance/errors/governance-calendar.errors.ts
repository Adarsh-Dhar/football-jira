import { govError } from "./error-factory.ts";
import { GOV_ERROR_CODES } from "./error-codes.ts";

export function governanceCalendarNotFound(governance_calendarId: string) {
  return govError({
    code: GOV_ERROR_CODES.GOVERNANCE_CALENDAR_NOT_FOUND,
    details: { governance_calendarId },
  });
}

export function governanceCalendarInvalidTransition(
  details?: Record<string, unknown>,
) {
  return govError({
    code: GOV_ERROR_CODES.GOVERNANCE_CALENDAR_INVALID_TRANSITION,
    details,
  });
}
