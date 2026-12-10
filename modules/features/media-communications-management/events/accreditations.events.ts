import { MEDIA_EVENT_NAMES } from "./event-names.ts";
import { createDomainEventFactory } from "./event.types.ts";

export const accreditationsEventNames = MEDIA_EVENT_NAMES.accreditations;
export const createAccreditationsEvent =
  createDomainEventFactory(accreditationsEventNames);
