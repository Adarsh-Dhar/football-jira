import { commandCentreError } from "./error-factory.ts";
import { COMMAND_CENTRE_ERROR_CODES } from "./error-codes.ts";

export function calendarEventNotFound(eventId: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.CALENDAR_EVENT_NOT_FOUND,
    details: { eventId },
  });
}

export function invalidCalendarEventTransition(
  from: string,
  to?: string,
) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.CALENDAR_EVENT_INVALID_TRANSITION,
    message: to
      ? `Cannot transition calendar event from '${from}' to '${to}'`
      : `Cannot update a calendar event in status '${from}'`,
    details: { from, to },
  });
}

export function invalidCalendarEventWindow(message: string) {
  return commandCentreError({
    code: COMMAND_CENTRE_ERROR_CODES.CALENDAR_EVENT_INVALID_WINDOW,
    message,
  });
}
