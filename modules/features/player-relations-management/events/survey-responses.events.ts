import { REL_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const surveyResponsesEventNames = REL_EVENT_NAMES.surveyResponses;
export const createSurveyResponsesEvent =
  createDomainEventFactory(surveyResponsesEventNames);
