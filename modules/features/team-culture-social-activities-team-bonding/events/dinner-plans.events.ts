import { CULTURE_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const dinnerPlansEventNames = CULTURE_EVENT_NAMES.dinnerPlans;
export const createDinnerPlansEvent =
  createDomainEventFactory(dinnerPlansEventNames);
