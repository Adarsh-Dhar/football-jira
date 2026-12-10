import { PPR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const contentCalendarEventNames = PPR_EVENT_NAMES.contentCalendar;
export const createContentCalendarEvent =
  createDomainEventFactory(contentCalendarEventNames);
