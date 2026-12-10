import { SEASON_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const reviewsEventNames = SEASON_EVENT_NAMES.reviews;
export const createReviewsEvent =
  createDomainEventFactory(reviewsEventNames);
