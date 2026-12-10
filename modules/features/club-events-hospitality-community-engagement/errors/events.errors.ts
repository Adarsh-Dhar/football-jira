import { ceventError } from "./error-factory.ts";
import { CEVENT_ERROR_CODES } from "./error-codes.ts";

export function eventsNotFound(eventsId: string) {
  return ceventError({
    code: CEVENT_ERROR_CODES.EVENTS_NOT_FOUND,
    details: { eventsId },
  });
}

export function eventsInvalidTransition(
  details?: Record<string, unknown>,
) {
  return ceventError({
    code: CEVENT_ERROR_CODES.EVENTS_INVALID_TRANSITION,
    details,
  });
}
