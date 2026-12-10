import { INJURY_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const assessmentEventNames = INJURY_EVENT_NAMES.assessments;
export const createAssessmentEvent =
  createDomainEventFactory(assessmentEventNames);
