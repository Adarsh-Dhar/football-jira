import { GOV_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const governanceCalendarEventNames = GOV_EVENT_NAMES.governanceCalendar;
export const createGovernanceCalendarEvent =
  createDomainEventFactory(governanceCalendarEventNames);
