import { CEVENT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const guestsEventNames = CEVENT_EVENT_NAMES.guests;
export const createGuestsEvent =
  createDomainEventFactory(guestsEventNames);
