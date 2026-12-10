import { WELF_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const supportRequestsEventNames = WELF_EVENT_NAMES.supportRequests;
export const createSupportRequestsEvent =
  createDomainEventFactory(supportRequestsEventNames);
