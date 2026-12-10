import { DEPENDENCY_ENGINE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const dependencyRuleEventNames =
  DEPENDENCY_ENGINE_EVENT_NAMES.dependencyRules;
export const createDependencyRuleEvent =
  createDomainEventFactory(dependencyRuleEventNames);
