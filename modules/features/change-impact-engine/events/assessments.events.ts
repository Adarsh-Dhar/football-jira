import { IMPACT_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const assessmentsEventNames = IMPACT_EVENT_NAMES.assessments;
export const createAssessmentEvent =
  createDomainEventFactory(assessmentsEventNames);
