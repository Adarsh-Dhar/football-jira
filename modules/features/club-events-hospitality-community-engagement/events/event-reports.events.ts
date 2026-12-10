import { CEVENT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const eventReportsEventNames = CEVENT_EVENT_NAMES.eventReports;
export const createEventReportsEvent =
  createDomainEventFactory(eventReportsEventNames);
