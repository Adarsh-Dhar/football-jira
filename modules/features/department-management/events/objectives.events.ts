import { DEPARTMENT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const objectiveEventNames =
  DEPARTMENT_EVENT_NAMES.objectives;
export const createObjectiveEvent =
  createDomainEventFactory(objectiveEventNames);
