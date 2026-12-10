import { cultureError } from "./error-factory.ts";
import { CULTURE_ERROR_CODES } from "./error-codes.ts";

export function eventsNotFound(eventsId: string) {
  return cultureError({
    code: CULTURE_ERROR_CODES.EVENTS_NOT_FOUND,
    details: { eventsId },
  });
}

export function eventsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return cultureError({
    code: CULTURE_ERROR_CODES.EVENTS_INVALID_TRANSITION,
    details,
  });
}
