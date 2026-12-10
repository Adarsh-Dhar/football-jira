import { NUTR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const feedbackEventNames = NUTR_EVENT_NAMES.feedback;
export const createFeedbackEvent =
  createDomainEventFactory(feedbackEventNames);
