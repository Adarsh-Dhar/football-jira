import { MEDIA_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const mediaRequestsEventNames = MEDIA_EVENT_NAMES.mediaRequests;
export const createMediaRequestsEvent =
  createDomainEventFactory(mediaRequestsEventNames);
