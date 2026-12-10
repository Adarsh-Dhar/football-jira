import { COMP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const eligibilityChecksEventNames = COMP_EVENT_NAMES.eligibilityChecks;
export const createEligibilityChecksEvent =
  createDomainEventFactory(eligibilityChecksEventNames);
