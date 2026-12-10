import { COACH_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const sessionPlanEventNames = COACH_EVENT_NAMES.sessionPlans;
export const createSessionPlanEvent =
  createDomainEventFactory(sessionPlanEventNames);
