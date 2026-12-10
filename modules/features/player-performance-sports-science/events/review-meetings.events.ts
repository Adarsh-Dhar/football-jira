import { PERF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const reviewMeetingEventNames = PERF_EVENT_NAMES.reviewMeetings;
export const createReviewMeetingEvent =
  createDomainEventFactory(reviewMeetingEventNames);
