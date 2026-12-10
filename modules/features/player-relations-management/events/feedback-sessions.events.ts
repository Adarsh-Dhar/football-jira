import { REL_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const feedbackSessionsEventNames = REL_EVENT_NAMES.feedbackSessions;
export const createFeedbackSessionsEvent =
  createDomainEventFactory(feedbackSessionsEventNames);
