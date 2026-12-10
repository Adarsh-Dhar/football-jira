import { AUTOM_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const automationRulesEventNames = AUTOM_EVENT_NAMES.automationRules;
export const createAutomationRulesEvent =
  createDomainEventFactory(automationRulesEventNames);
