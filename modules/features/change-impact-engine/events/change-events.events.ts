import { IMPACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const changeEventsEventNames = IMPACT_EVENT_NAMES.changeEvents;
export const createChangeEvent =
  createDomainEventFactory(changeEventsEventNames);
