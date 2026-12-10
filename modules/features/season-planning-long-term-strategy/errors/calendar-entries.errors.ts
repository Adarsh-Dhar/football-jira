import { seasonError } from "./error-factory.ts";
import { SEASON_ERROR_CODES } from "./error-codes.ts";

export function calendarEntriesNotFound(calendar_entriesId: string) {
  return seasonError({
    code: SEASON_ERROR_CODES.CALENDAR_ENTRIES_NOT_FOUND,
    details: { calendar_entriesId },
  });
}

export function calendarEntriesInvalidTransition(
  details?: Record<string, unknown>,
) {
  return seasonError({
    code: SEASON_ERROR_CODES.CALENDAR_ENTRIES_INVALID_TRANSITION,
    details,
  });
}
