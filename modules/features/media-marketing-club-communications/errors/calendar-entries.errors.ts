import { mktgError } from "./error-factory.ts";
import { MKTG_ERROR_CODES } from "./error-codes.ts";

export function calendarEntriesNotFound(calendar_entriesId: string) {
  return mktgError({
    code: MKTG_ERROR_CODES.CALENDAR_ENTRIES_NOT_FOUND,
    details: { calendar_entriesId },
  });
}

export function calendarEntriesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return mktgError({
    code: MKTG_ERROR_CODES.CALENDAR_ENTRIES_INVALID_TRANSITION,
    details,
  });
}
