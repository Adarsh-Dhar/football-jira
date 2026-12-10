import { HR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const performanceReviewsEventNames = HR_EVENT_NAMES.performanceReviews;
export const createPerformanceReviewsEvent =
  createDomainEventFactory(performanceReviewsEventNames);
