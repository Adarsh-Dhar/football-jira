import { LOGI_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const tripsEventNames = LOGI_EVENT_NAMES.trips;
export const createTripsEvent =
  createDomainEventFactory(tripsEventNames);
