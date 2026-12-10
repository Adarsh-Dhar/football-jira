import { MEDP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const clearanceRequestsEventNames = MEDP_EVENT_NAMES.clearanceRequests;
export const createClearanceRequestEvent =
  createDomainEventFactory(clearanceRequestsEventNames);
