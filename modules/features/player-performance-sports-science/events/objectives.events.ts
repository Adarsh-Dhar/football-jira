import { PERF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const objectiveEventNames = PERF_EVENT_NAMES.objectives;
export const createObjectiveEvent =
  createDomainEventFactory(objectiveEventNames);
