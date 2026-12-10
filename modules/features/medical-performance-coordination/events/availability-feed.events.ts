import { MEDP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const availabilityFeedEventNames = MEDP_EVENT_NAMES.availabilityFeed;
export const createAvailabilityFeedEvent =
  createDomainEventFactory(availabilityFeedEventNames);
