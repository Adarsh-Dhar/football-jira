import { DEPENDENCY_ENGINE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const eventTypeEventNames =
  DEPENDENCY_ENGINE_EVENT_NAMES.eventTypes;
export const createEventTypeEvent =
  createDomainEventFactory(eventTypeEventNames);
