import { ELIG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const internalRestrictionNames =
  ELIG_EVENT_NAMES.internalRestrictions;
export const createInternalRestrictionEvent =
  createDomainEventFactory(internalRestrictionNames);
