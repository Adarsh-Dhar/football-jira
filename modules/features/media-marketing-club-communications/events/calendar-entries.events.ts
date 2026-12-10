import { MKTG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const calendarEntriesEventNames = MKTG_EVENT_NAMES.calendarEntries;
export const createCalendarEntriesEvent =
  createDomainEventFactory(calendarEntriesEventNames);
