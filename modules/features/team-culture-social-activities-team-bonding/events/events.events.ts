import { CULTURE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const eventsEventNames = CULTURE_EVENT_NAMES.events;
export const createEventsEvent =
  createDomainEventFactory(eventsEventNames);
