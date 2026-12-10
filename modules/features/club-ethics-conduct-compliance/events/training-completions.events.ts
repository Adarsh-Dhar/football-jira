import { ETHICS_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const trainingCompletionsEventNames = ETHICS_EVENT_NAMES.trainingCompletions;
export const createTrainingCompletionsEvent =
  createDomainEventFactory(trainingCompletionsEventNames);
