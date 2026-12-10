import { PERF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const fitnessTestEventNames = PERF_EVENT_NAMES.fitnessTests;
export const createFitnessTestEvent =
  createDomainEventFactory(fitnessTestEventNames);
