import { PPR_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const mediaRequestsEventNames = PPR_EVENT_NAMES.mediaRequests;
export const createMediaRequestsEvent =
  createDomainEventFactory(mediaRequestsEventNames);
