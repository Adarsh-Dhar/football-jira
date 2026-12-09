import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const trainingEventNames = ACADEMY_EVENT_NAMES.training;
export const createTrainingEvent =
  createDomainEventFactory(trainingEventNames);
