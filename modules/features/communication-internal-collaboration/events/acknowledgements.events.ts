import { COMMS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const acknowledgementsEventNames = COMMS_EVENT_NAMES.acknowledgements;
export const createAcknowledgementsEvent =
  createDomainEventFactory(acknowledgementsEventNames);
