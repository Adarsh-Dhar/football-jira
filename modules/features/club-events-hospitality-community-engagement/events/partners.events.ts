import { CEVENT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const partnersEventNames = CEVENT_EVENT_NAMES.partners;
export const createPartnersEvent =
  createDomainEventFactory(partnersEventNames);
