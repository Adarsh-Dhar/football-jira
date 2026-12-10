import { DISC_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const appealsEventNames = DISC_EVENT_NAMES.appeals;
export const createAppealsEvent =
  createDomainEventFactory(appealsEventNames);
