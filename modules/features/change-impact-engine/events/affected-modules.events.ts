import { IMPACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const affectedModulesEventNames = IMPACT_EVENT_NAMES.affectedModules;
export const createAffectedModuleEvent =
  createDomainEventFactory(affectedModulesEventNames);
