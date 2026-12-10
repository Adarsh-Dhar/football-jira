import { ELIG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const eligibilityCheckNames = ELIG_EVENT_NAMES.eligibilityChecks;
export const createEligibilityCheckEvent =
  createDomainEventFactory(eligibilityCheckNames);
