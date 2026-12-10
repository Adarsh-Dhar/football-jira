import { INJURY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const injuryEventNames = INJURY_EVENT_NAMES.injuries;
export const createInjuryEvent =
  createDomainEventFactory(injuryEventNames);
