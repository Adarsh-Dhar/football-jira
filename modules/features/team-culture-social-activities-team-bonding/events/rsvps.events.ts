import { CULTURE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const rsvpsEventNames = CULTURE_EVENT_NAMES.rsvps;
export const createRsvpsEvent =
  createDomainEventFactory(rsvpsEventNames);
