import { PERF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const trainingLoadEventNames = PERF_EVENT_NAMES.trainingLoads;
export const createTrainingLoadEvent =
  createDomainEventFactory(trainingLoadEventNames);
