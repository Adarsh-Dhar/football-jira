import { COACH_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const trainingGroupEventNames = COACH_EVENT_NAMES.trainingGroups;
export const createTrainingGroupEvent =
  createDomainEventFactory(trainingGroupEventNames);
