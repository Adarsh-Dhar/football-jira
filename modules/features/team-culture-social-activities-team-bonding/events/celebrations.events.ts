import { CULTURE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const celebrationsEventNames = CULTURE_EVENT_NAMES.celebrations;
export const createCelebrationsEvent =
  createDomainEventFactory(celebrationsEventNames);
