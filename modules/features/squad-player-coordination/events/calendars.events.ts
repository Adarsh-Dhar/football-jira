import { SQUAD_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const CalendarEventNames = SQUAD_EVENT_NAMES.calendars;
export const createCalendarEvent =
  createDomainEventFactory(CalendarEventNames);
