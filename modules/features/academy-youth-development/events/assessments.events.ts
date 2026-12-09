import { ACADEMY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const assessmentEventNames = ACADEMY_EVENT_NAMES.assessments;
export const createAssessmentEvent =
  createDomainEventFactory(assessmentEventNames);
