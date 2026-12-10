import { IMPACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const actionPlansEventNames = IMPACT_EVENT_NAMES.actionPlans;
export const createActionPlanEvent =
  createDomainEventFactory(actionPlansEventNames);
