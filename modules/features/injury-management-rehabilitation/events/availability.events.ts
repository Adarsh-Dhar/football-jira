import { INJURY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const availabilityEventNames = INJURY_EVENT_NAMES.availability;
export const createAvailabilityEvent =
  createDomainEventFactory(availabilityEventNames);
