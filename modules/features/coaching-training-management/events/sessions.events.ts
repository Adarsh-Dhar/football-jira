import { COACH_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const sessionEventNames = COACH_EVENT_NAMES.sessions;
export const createSessionEvent =
  createDomainEventFactory(sessionEventNames);
