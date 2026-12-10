import { ELIG_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const thresholdRuleNames = ELIG_EVENT_NAMES.thresholdRules;
export const createThresholdRuleEvent =
  createDomainEventFactory(thresholdRuleNames);
