import { PERF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const fitnessResultEventNames = PERF_EVENT_NAMES.fitnessResults;
export const createFitnessResultEvent =
  createDomainEventFactory(fitnessResultEventNames);
