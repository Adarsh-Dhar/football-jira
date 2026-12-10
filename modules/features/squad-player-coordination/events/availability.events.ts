import { SQUAD_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const AvailabilityEventNames = SQUAD_EVENT_NAMES.availability;
export const createAvailabilityEvent =
  createDomainEventFactory(AvailabilityEventNames);
