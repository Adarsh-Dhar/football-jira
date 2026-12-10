import { INJURY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const treatmentPlanEventNames = INJURY_EVENT_NAMES.treatmentPlans;
export const createTreatmentPlanEvent =
  createDomainEventFactory(treatmentPlanEventNames);
