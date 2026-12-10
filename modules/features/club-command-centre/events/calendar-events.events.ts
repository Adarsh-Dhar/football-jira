import { CMD_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const calendarEventNames = CMD_EVENT_NAMES.calendarEvents;
export const createCalendarEvent =
  createDomainEventFactory(calendarEventNames);
