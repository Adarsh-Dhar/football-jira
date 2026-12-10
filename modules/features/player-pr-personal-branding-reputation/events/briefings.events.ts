import { PPR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const briefingsEventNames = PPR_EVENT_NAMES.briefings;
export const createBriefingsEvent =
  createDomainEventFactory(briefingsEventNames);
