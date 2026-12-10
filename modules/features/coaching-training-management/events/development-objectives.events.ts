import { COACH_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const developmentObjectiveEventNames =
  COACH_EVENT_NAMES.developmentObjectives;
export const createDevelopmentObjectiveEvent =
  createDomainEventFactory(developmentObjectiveEventNames);
