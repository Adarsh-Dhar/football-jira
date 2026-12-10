import { SEASON_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const calendarEntriesEventNames = SEASON_EVENT_NAMES.calendarEntries;
export const createCalendarEntriesEvent =
  createDomainEventFactory(calendarEntriesEventNames);
