import { INJURY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const rehabSessionEventNames = INJURY_EVENT_NAMES.rehabSessions;
export const createRehabSessionEvent =
  createDomainEventFactory(rehabSessionEventNames);
