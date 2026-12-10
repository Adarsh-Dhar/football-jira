import { REL_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const concernsRequestsEventNames = REL_EVENT_NAMES.concernsRequests;
export const createConcernsRequestsEvent =
  createDomainEventFactory(concernsRequestsEventNames);
