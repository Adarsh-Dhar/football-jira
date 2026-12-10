import { CULTURE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const transportEventNames = CULTURE_EVENT_NAMES.transport;
export const createTransportEvent =
  createDomainEventFactory(transportEventNames);
