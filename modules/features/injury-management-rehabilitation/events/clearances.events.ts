import { INJURY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const clearanceEventNames = INJURY_EVENT_NAMES.clearances;
export const createClearanceEvent =
  createDomainEventFactory(clearanceEventNames);
