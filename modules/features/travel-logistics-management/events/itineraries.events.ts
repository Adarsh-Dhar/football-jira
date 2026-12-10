import { LOGI_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const itinerariesEventNames = LOGI_EVENT_NAMES.itineraries;
export const createItinerariesEvent =
  createDomainEventFactory(itinerariesEventNames);
