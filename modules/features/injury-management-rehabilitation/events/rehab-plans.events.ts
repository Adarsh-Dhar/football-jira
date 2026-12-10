import { INJURY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const rehabPlanEventNames = INJURY_EVENT_NAMES.rehabPlans;
export const createRehabPlanEvent =
  createDomainEventFactory(rehabPlanEventNames);
