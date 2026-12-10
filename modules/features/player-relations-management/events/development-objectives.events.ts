import { REL_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const developmentObjectivesEventNames = REL_EVENT_NAMES.developmentObjectives;
export const createDevelopmentObjectivesEvent =
  createDomainEventFactory(developmentObjectivesEventNames);
