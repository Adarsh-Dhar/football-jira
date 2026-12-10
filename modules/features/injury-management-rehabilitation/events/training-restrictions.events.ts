import { INJURY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const trainingRestrictionEventNames = INJURY_EVENT_NAMES.trainingRestrictions;
export const createTrainingRestrictionEvent =
  createDomainEventFactory(trainingRestrictionEventNames);
