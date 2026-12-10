import { INJURY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const returnToTrainingEventNames = INJURY_EVENT_NAMES.returnToTraining;
export const createReturnToTrainingEvent =
  createDomainEventFactory(returnToTrainingEventNames);
