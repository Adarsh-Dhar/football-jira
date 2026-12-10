import { COACH_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const trainingProgrammeEventNames =
  COACH_EVENT_NAMES.trainingProgrammes;
export const createTrainingProgrammeEvent =
  createDomainEventFactory(trainingProgrammeEventNames);
