import { AIOPS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const briefingsEventNames = AIOPS_EVENT_NAMES.briefings;
export const createBriefingsEvent =
  createDomainEventFactory(briefingsEventNames);
