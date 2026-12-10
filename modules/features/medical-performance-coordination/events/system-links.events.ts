import { MEDP_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const systemLinksEventNames = MEDP_EVENT_NAMES.systemLinks;
export const createSystemLinkEvent =
  createDomainEventFactory(systemLinksEventNames);
