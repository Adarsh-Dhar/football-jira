import { IMPACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const rulesEventNames = IMPACT_EVENT_NAMES.rules;
export const createRuleEvent =
  createDomainEventFactory(rulesEventNames);
